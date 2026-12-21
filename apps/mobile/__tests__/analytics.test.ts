import { afterEach, describe, expect, it, jest } from '@jest/globals';

const mockInit = jest.fn(async (..._args: unknown[]) => undefined);
const mockTrack = jest.fn((..._args: unknown[]) => undefined);
const mockIdentify = jest.fn(async (..._args: unknown[]) => undefined);
const mockReset = jest.fn();
const mockFlush = jest.fn();
const mockSetFlushBatchSize = jest.fn((..._args: unknown[]) => undefined);
const mockSetUseIpAddressForGeolocation = jest.fn((..._args: unknown[]) => undefined);
const mockPeopleSet = jest.fn((..._args: unknown[]) => undefined);
const mockRegisterSuperProperties = jest.fn((..._args: unknown[]) => undefined);
const mockLoadFlags = jest.fn(async () => undefined);
const mockFlagsReset = jest.fn(async () => undefined);
const mockGetAllVariants = jest.fn(async () => new Map<string, { key: string; value: boolean }>());
const mockIsEnabled = jest.fn(async (_name: string, fallback = false) => fallback);
const mockMixpanel = jest.fn((..._args: unknown[]) => ({
  init: mockInit,
  track: mockTrack,
  identify: mockIdentify,
  reset: mockReset,
  flush: mockFlush,
  setFlushBatchSize: mockSetFlushBatchSize,
  setUseIpAddressForGeolocation: mockSetUseIpAddressForGeolocation,
  getPeople: () => ({ set: mockPeopleSet }),
  registerSuperProperties: mockRegisterSuperProperties,
  flags: {
    loadFlags: mockLoadFlags,
    reset: mockFlagsReset,
    getAllVariants: mockGetAllVariants,
    isEnabled: mockIsEnabled,
  },
}));

jest.mock('mixpanel-react-native', () => ({ Mixpanel: mockMixpanel }));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
  },
}));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.0' } },
}));

describe('analytics', () => {
  const original = process.env.EXPO_PUBLIC_MIXPANEL_TOKEN;

  afterEach(() => {
    process.env.EXPO_PUBLIC_MIXPANEL_TOKEN = original;
    jest.resetModules();
    jest.clearAllMocks();
    mockGetAllVariants.mockResolvedValue(new Map());
    mockIsEnabled.mockImplementation(async (_name: string, fallback = false) => fallback);
  });

  it('ne contacte pas Mixpanel sans jeton', async () => {
    process.env.EXPO_PUBLIC_MIXPANEL_TOKEN = '';
    const analytics = require('../src/lib/analytics') as typeof import('../src/lib/analytics');
    await analytics.startAnalytics();
    analytics.track('App Opened');
    expect(mockMixpanel).not.toHaveBeenCalled();
    expect(mockTrack).not.toHaveBeenCalled();
  });

  it('initialise Mixpanel sur les serveurs européens', async () => {
    process.env.EXPO_PUBLIC_MIXPANEL_TOKEN = 'test-token';
    const analytics = require('../src/lib/analytics') as typeof import('../src/lib/analytics');
    analytics.track('Screen Viewed', { screen: 'connexion' });
    await analytics.startAnalytics();
    expect(mockMixpanel).toHaveBeenCalledWith('test-token', false, false, expect.anything());
    expect(mockInit).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ app_version: '1.0.0' }),
      'https://api-eu.mixpanel.com',
      false,
      expect.objectContaining({ enabled: true }),
    );
    expect(mockTrack).toHaveBeenCalledWith('App Opened', { cold: true });
    expect(mockTrack).toHaveBeenCalledWith('Screen Viewed', { screen: 'connexion' });

    analytics.viewScreen('priere');
    analytics.viewScreen('reglages');
    expect(mockTrack).toHaveBeenCalledWith('Screen Left', expect.objectContaining({ screen: 'priere' }));
    expect(mockTrack).toHaveBeenCalledWith('Screen Viewed', { screen: 'reglages' });

    mockGetAllVariants.mockResolvedValue(new Map([['ramadan_tracker', { key: 'on', value: true }]]));
    mockIsEnabled.mockImplementation(async (name: string, fallback = false) => (name === 'ramadan_tracker' ? true : fallback));
    await analytics.reloadFeatureFlags();
    const flags = require('../src/lib/featureFlags') as typeof import('../src/lib/featureFlags');
    expect(flags.getFeatureFlags().ramadanTracker).toBe(true);
  });

  it('ouvre le jeûne seulement si le flag fasting tracker est actif', async () => {
    process.env.EXPO_PUBLIC_MIXPANEL_TOKEN = 'test-token';
    mockGetAllVariants.mockResolvedValue(
      new Map([
        ['fasting-tracker', { key: 'on', value: true }],
        ['Ramadan tracker', { key: 'off', value: false }],
      ]),
    );
    mockIsEnabled.mockImplementation(async (name: string, fallback = false) => {
      if (name === 'fasting-tracker') return true;
      if (name === 'Ramadan tracker') return false;
      return fallback;
    });
    const analytics = require('../src/lib/analytics') as typeof import('../src/lib/analytics');
    const flags = require('../src/lib/featureFlags') as typeof import('../src/lib/featureFlags');
    await analytics.startAnalytics();
    expect(flags.getFeatureFlags()).toEqual({
      ready: true,
      fastingTracker: true,
      ramadanTracker: false,
      treasures: false,
      googleAuth: true,
      appleAuth: true,
      facebookAuth: true,
    });
  });

  it('laisse les suivis fermés si Mixpanel ne renvoie aucun flag', async () => {
    process.env.EXPO_PUBLIC_MIXPANEL_TOKEN = 'test-token';
    const analytics = require('../src/lib/analytics') as typeof import('../src/lib/analytics');
    const flags = require('../src/lib/featureFlags') as typeof import('../src/lib/featureFlags');
    await analytics.startAnalytics();
    expect(flags.getFeatureFlags()).toEqual({
      ready: true,
      fastingTracker: false,
      ramadanTracker: false,
      treasures: false,
      googleAuth: true,
      appleAuth: true,
      facebookAuth: true,
    });
    expect(mockIsEnabled).not.toHaveBeenCalled();
  });

  it('masque un fournisseur seulement si son flag est désactivé', async () => {
    process.env.EXPO_PUBLIC_MIXPANEL_TOKEN = 'test-token';
    mockGetAllVariants.mockResolvedValue(
      new Map([
        ['google_auth_provider', { key: 'off', value: false }],
        ['facebook_auth_provider', { key: 'on', value: true }],
      ]),
    );
    mockIsEnabled.mockImplementation(async (name: string, fallback = false) => {
      if (name === 'google_auth_provider') return false;
      if (name === 'facebook_auth_provider') return true;
      return fallback;
    });
    const analytics = require('../src/lib/analytics') as typeof import('../src/lib/analytics');
    const flags = require('../src/lib/featureFlags') as typeof import('../src/lib/featureFlags');
    await analytics.startAnalytics();
    expect(flags.getFeatureFlags()).toEqual({
      ready: true,
      fastingTracker: false,
      ramadanTracker: false,
      treasures: false,
      googleAuth: false,
      appleAuth: true,
      facebookAuth: true,
    });
    expect(flags.authProviderEnabled('google')).toBe(false);
    expect(flags.authProviderEnabled('apple')).toBe(true);
  });

  it('ouvre les trésors seulement si le flag treasure_enable est actif', async () => {
    process.env.EXPO_PUBLIC_MIXPANEL_TOKEN = 'test-token';
    mockGetAllVariants.mockResolvedValue(new Map([['treasure_enable', { key: 'on', value: true }]]));
    mockIsEnabled.mockImplementation(async (name: string, fallback = false) =>
      name === 'treasure_enable' ? true : fallback,
    );
    const analytics = require('../src/lib/analytics') as typeof import('../src/lib/analytics');
    const flags = require('../src/lib/featureFlags') as typeof import('../src/lib/featureFlags');
    await analytics.startAnalytics();
    expect(flags.getFeatureFlags().treasures).toBe(true);
  });
});
