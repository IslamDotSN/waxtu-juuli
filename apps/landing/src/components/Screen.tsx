import screens from '@/config/screens.json';
import { defaultLocale, type Locale } from '@/i18n/locales';

export type ScreenName = 'home' | 'mark' | 'regularity' | 'time' | 'khushu';
type Size = { width: number; height: number };

const manifest = screens as Record<string, Partial<Record<ScreenName, Size>>>;

/** La capture dans la langue de la page, sinon celle de la langue par défaut, sinon rien. */
export function findScreen(name: ScreenName, locale: Locale) {
  for (const folder of [locale, defaultLocale]) {
    const size = manifest[folder]?.[name];
    if (size) return { ...size, base: `/images/${folder}/${name}` };
  }
  return null;
}

type Props = { name: ScreenName; locale: Locale; alt: string; sizes: string; priority?: boolean; className?: string };

export function Screen({ name, locale, alt, sizes, priority = false, className }: Props) {
  const screen = findScreen(name, locale);
  if (!screen) return null;
  return (
    <img
      src={`${screen.base}-780.webp`}
      srcSet={`${screen.base}-390.webp 390w, ${screen.base}-780.webp 780w`}
      sizes={sizes}
      width={screen.width}
      height={screen.height}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={className}
    />
  );
}
