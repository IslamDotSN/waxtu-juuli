import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { createElement } from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';

import { DEFAULT_FOCUS, FocusSettings } from '../src/focus/engine';
import { FocusProvider, useFocus, useFocusSession } from '../src/focus/FocusContext';
import type { FocusNativeModule, FocusPlan } from '../src/focus/native';
import { DAKAR, getPrayerWindows } from '../src/lib/prayers';
import type { PrayerLog } from '../src/lib/streaks';

const mockPrayer = {
  ready: true,
  place: DAKAR,
  log: {} as PrayerLog,
  settings: { onboarded: true, names: 'wolof' },
};
const mockStorage: { saved: Partial<FocusSettings> } = { saved: {} };

jest.mock('../src/state/PrayerContext', () => ({ usePrayer: () => mockPrayer }));
jest.mock('../src/state/AuthContext', () => ({ AUTH_REQUIRED: false, useAuth: () => ({ ready: true, session: null }) }));
jest.mock('../src/state/storage', () => ({
  loadJSON: async () => mockStorage.saved,
  saveJSON: async (_: string, value: Partial<FocusSettings>) => {
    mockStorage.saved = value;
  },
}));

const TODAY = '2026-12-28';
const tisbar = getPrayerWindows(DAKAR, new Date(2026, 11, 28, 12))[1];
const DURING = new Date(tisbar.start.getTime() + 5 * 60_000);
const ON: FocusSettings = { ...DEFAULT_FOCUS, enabled: true, configured: true, apps: ['com.whatsapp'], selectionCount: 1 };

/** Faux téléphone : applique le plan tout de suite, comme le module iPhone. */
function phone() {
  const state = {
    plan: null as FocusPlan | null,
    releases: {} as Record<string, number>,
    missing: [] as ReturnType<FocusNativeModule['missingPermissions']>,
    works: true,
    change: () => undefined as void,
  };
  const active = () =>
    (state.plan?.occurrences ?? []).filter(
      (o) => o.startsAt <= Date.now() && Date.now() < o.expiresAt && (state.releases[o.prayerId] ?? 0) <= Date.now(),
    );
  const native: FocusNativeModule = {
    isSupported: () => true,
    missingPermissions: () => state.missing,
    requestPermission: jest.fn(async () => undefined),
    revokePermissions: async () => undefined,
    listApps: async () => [],
    selectApps: async () => 3,
    clearSelection: jest.fn(),
    configure: jest.fn((plan: string) => {
      state.plan = JSON.parse(plan) as FocusPlan;
    }),
    reconcile: () => undefined,
    releases: () => state.releases,
    setReleases: (releases) => {
      state.releases = releases;
    },
    disableAndClear: jest.fn(() => {
      state.plan = null;
      state.releases = {};
    }),
    status: () => ({ applied: state.works && active().length > 0, failed: false }),
    addListener: (_, listener) => {
      state.change = listener;
      return { remove: () => undefined };
    },
  };
  return { state, native, active };
}

describe('lien entre l’app et le téléphone', () => {
  let tree: ReactTestRenderer | null = null;
  let seen: { focus: ReturnType<typeof useFocus>; state: string };

  function Probe() {
    const focus = useFocus();
    const session = useFocusSession();
    seen = { focus, state: session.state };
    return null;
  }
  const element = (native: FocusNativeModule | null) =>
    createElement(FocusProvider, { module: native } as Parameters<typeof FocusProvider>[0], createElement(Probe));
  const open = async (native: FocusNativeModule | null) => {
    await act(async () => {
      tree = create(element(native));
    });
  };
  /** Une prière cochée change le journal local, et rien d'autre. */
  const mark = async (native: FocusNativeModule, log: PrayerLog) => {
    mockPrayer.log = log;
    await act(async () => tree?.update(element(native)));
  };

  beforeEach(() => {
    jest.useFakeTimers({ now: DURING });
    mockPrayer.log = {};
    mockStorage.saved = ON;
  });
  afterEach(async () => {
    await act(async () => tree?.unmount());
    jest.useRealTimers();
  });

  it('reste indisponible sans module natif', async () => {
    await open(null);
    expect(seen.focus.available).toBe(false);
    expect(seen.state).toBe('unavailable');
  });

  it('ne fait rien tant que le mode n’est pas activé', async () => {
    mockStorage.saved = {};
    const { native } = phone();
    await open(native);
    expect(seen.state).toBe('disabled');
    expect(native.configure).not.toHaveBeenCalled();
    expect(native.requestPermission).not.toHaveBeenCalled();
  });

  it('débloque dès que la prière est cochée, sans réseau', async () => {
    const { native, state, active } = phone();
    await open(native);
    expect(seen.state).toBe('active');
    await mark(native, { [TODAY]: { tisbar: 'on_time' } });
    expect(active()).toEqual([]);
    expect(state.plan?.occurrences[0].prayerId).toBe(`${TODAY}/takussan`);
    expect(seen.state).toBe('scheduled');
  });

  it('garde la session si une autre prière est cochée', async () => {
    const { native, active } = phone();
    await open(native);
    await mark(native, { [TODAY]: { fadjr: 'late' } });
    expect(active()).toHaveLength(1);
    expect(seen.state).toBe('active');
  });

  it('fait une pause, arrête et reprend sans cocher la prière', async () => {
    const { native, active } = phone();
    await open(native);
    await act(async () => seen.focus.pause());
    expect(seen.state).toBe('paused');
    expect(active()).toEqual([]);
    await act(async () => seen.focus.resume());
    expect(seen.state).toBe('active');
    await act(async () => seen.focus.end());
    expect(active()).toEqual([]);
    expect(mockPrayer.log).toEqual({});
  });

  it('voit une pause faite depuis l’écran de restriction', async () => {
    const { native, state } = phone();
    await open(native);
    state.releases = { [`${TODAY}/tisbar`]: Date.now() + 60_000 };
    await act(async () => state.change());
    expect(seen.state).toBe('paused');
  });

  it('dit que la session ne marche pas si le téléphone ne la confirme pas', async () => {
    const { native, state } = phone();
    state.works = false;
    await open(native);
    expect(seen.state).toBe('error');
  });

  it('demande l’autorisation retirée au lieu de dire que le mode marche', async () => {
    const { native, state } = phone();
    state.missing = ['usage'];
    await open(native);
    expect(seen.state).toBe('permissionRequired');
  });

  it('retire tout quand on désactive ou qu’il n’y a plus d’appli', async () => {
    const { native, state } = phone();
    await open(native);
    await act(async () => seen.focus.update({ enabled: false }));
    expect(state.plan).toBeNull();
    expect(seen.state).toBe('disabled');
    await act(async () => seen.focus.update({ enabled: true, apps: [], selectionCount: 0 }));
    expect(state.plan).toBeNull();
    expect(seen.state).toBe('ready');
  });

  it('passe seul à la session suivante, puis à la fin', async () => {
    jest.setSystemTime(tisbar.start.getTime() - 16 * 60_000);
    const { native } = phone();
    await open(native);
    expect(seen.state).toBe('scheduled');
    await act(async () => jest.advanceTimersByTime(66_000));
    expect(seen.state).toBe('active');
    await act(async () => jest.advanceTimersByTime(75 * 60_000));
    expect(seen.state).toBe('scheduled');
  });

  it('efface les choix sans redonner l’invitation', async () => {
    const { native } = phone();
    await open(native);
    await act(async () => seen.focus.erase());
    expect(native.clearSelection).toHaveBeenCalled();
    expect(mockStorage.saved).toEqual({ ...DEFAULT_FOCUS, inviteDismissed: true });
  });
});
