import { describe, expect, it } from '@jest/globals';

import { matchFlagKey, normalizeFlagKey } from '../src/lib/featureFlags';

describe('feature flags', () => {
  it('reconnaît la clé Mixpanel malgré les espaces et la casse', () => {
    expect(normalizeFlagKey('Ramadan tracker')).toBe('ramadan-tracker');
    expect(matchFlagKey(['fasting-tracker', 'other'], 'fasting tracker')).toBe('fasting-tracker');
    expect(matchFlagKey(['Ramadan tracker'], 'ramadan_tracker')).toBe('Ramadan tracker');
    expect(matchFlagKey(['prayer'], 'fasting tracker')).toBeNull();
    expect(matchFlagKey(['google_auth_provider'], 'google_auth_provider')).toBe('google_auth_provider');
    expect(matchFlagKey(['treasure_enable'], 'treasure_enable')).toBe('treasure_enable');
    expect(matchFlagKey(['Treasure-Enable'], 'treasure_enable')).toBe('Treasure-Enable');
  });
});
