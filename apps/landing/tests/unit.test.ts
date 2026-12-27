import { describe, expect, it } from 'vitest';

import { legalHref, legalPageFromSlug, legalPages } from '@/config/legal';
import { locales, messages, pickLocale } from '@/i18n/locales';
import { detectOs } from '@/lib/platform';
import { trafficSource } from '@/lib/source';

describe('detectOs', () => {
  it.each([
    ['Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/140', 5, 'android'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)', 5, 'ios'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari', 5, 'ios'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari', 0, 'desktop'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 10, 'desktop'],
  ])('%s (%i) → %s', (ua, touch, os) => expect(detectOs(ua, touch)).toBe(os));
});

describe('pickLocale', () => {
  const known = ['fr', 'en'];
  it('garde le choix déjà fait', () => expect(pickLocale('en', ['fr-FR'], known, 'fr')).toBe('en'));
  it('ignore un choix inconnu', () => expect(pickLocale('xx', ['en-GB'], known, 'fr')).toBe('en'));
  it('prend la première langue connue', () => expect(pickLocale(null, ['wo', 'en-US', 'fr'], known, 'fr')).toBe('en'));
  it('revient à la langue par défaut', () => expect(pickLocale(null, ['de'], known, 'fr')).toBe('fr'));
});

describe('trafficSource', () => {
  it('lit la campagne et le domaine d’origine, sans l’adresse complète', () =>
    expect(trafficSource('?utm_source=ig&utm_campaign=ramadan&autre=1', 'https://l.instagram.com/x?u=secret', 'site.test')).toEqual({
      utm_source: 'ig',
      utm_campaign: 'ramadan',
      traffic_source: 'l.instagram.com',
    }));
  it('ignore une origine interne', () =>
    expect(trafficSource('', 'https://site.test/', 'site.test')).toEqual({ traffic_source: 'direct' }));
  it('préfère l’origine transmise par la page racine', () =>
    expect(trafficSource('?ref=google.com', 'https://site.test/', 'site.test').traffic_source).toBe('google.com'));
});

describe('pages légales', () => {
  it('retrouve chaque page depuis son adresse', () => {
    for (const locale of locales) {
      for (const page of legalPages) {
        const href = legalHref(locale, page);
        const slug = href.split('/').filter(Boolean)[1];
        expect(legalPageFromSlug(locale, slug)).toBe(page);
      }
    }
  });
});

describe('traductions', () => {
  const keys = (o: object, p = ''): string[] =>
    Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`]));
  it.each(locales)('%s a les mêmes clés que le français', (l) => expect(keys(messages[l]).sort()).toEqual(keys(messages.fr).sort()));
});
