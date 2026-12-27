import { beforeEach, describe, expect, it, vi } from 'vitest';

const mixpanel = {
  init: vi.fn(),
  track: vi.fn(),
  has_opted_out_tracking: vi.fn(() => false),
  opt_in_tracking: vi.fn(),
  opt_out_tracking: vi.fn(),
};
vi.mock('mixpanel-browser', () => ({ default: mixpanel }));

async function load(options: { token?: string; gpc?: boolean } = {}) {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_MIXPANEL_TOKEN', options.token ?? 'jeton');
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
  vi.stubGlobal('navigator', { globalPrivacyControl: options.gpc });
  vi.stubGlobal('location', { search: '?utm_source=ig', host: 'site.test' });
  vi.stubGlobal('document', { referrer: '', documentElement: { lang: 'fr', dataset: { os: 'ios' } } });
  return import('@/lib/analytics');
}

describe('mesure d’audience', () => {
  beforeEach(() => vi.clearAllMocks());
  const click = { store: 'appStore', placement: 'hero' } as const;

  it('n’envoie rien avant l’accord, puis envoie ce qui attendait', async () => {
    const a = await load();
    a.track('store_download_clicked', click);
    expect(mixpanel.init).not.toHaveBeenCalled();
    await a.setConsent('granted');
    expect(mixpanel.track).toHaveBeenCalledExactlyOnceWith(
      'store_download_clicked',
      { ...click, os: 'ios', language: 'fr', utm_source: 'ig', traffic_source: 'direct' },
      { transport: 'sendBeacon' },
    );
  });

  it('efface l’attente après un refus', async () => {
    const a = await load();
    a.track('landing_page_viewed', {});
    await a.setConsent('denied');
    await a.setConsent('granted');
    expect(mixpanel.track).not.toHaveBeenCalled();
  });

  it('arrête l’envoi quand l’accord est retiré', async () => {
    const a = await load();
    await a.setConsent('granted');
    await a.setConsent('denied');
    a.track('landing_page_viewed', {});
    expect(mixpanel.opt_out_tracking).toHaveBeenCalled();
    expect(mixpanel.track).not.toHaveBeenCalled();
  });

  it('respecte Global Privacy Control et l’absence de jeton', async () => {
    const gpc = await load({ gpc: true });
    await gpc.startAnalytics();
    const none = await load({ token: '' });
    await none.setConsent('granted');
    expect(mixpanel.init).not.toHaveBeenCalled();
  });
});
