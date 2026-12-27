import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { ImageResponse } from 'next/og';

import { LOGO_PATH, LOGO_VIEWBOX } from '@/components/logo-path';
import { type Locale, locales } from '@/i18n/locales';
import { getT } from '@/i18n/translator';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ file: `${locale}.png` }));
}

/** Image de partage de chaque langue, écrite dans `out/og/<langue>.png`. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const locale = (await params).file.replace('.png', '') as Locale;
  const font = await readFile(path.join(process.cwd(), 'assets/fonts/Questrial-Regular.ttf'));
  return new ImageResponse(
    <div
      style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', gap: 80, padding: 90, background: '#074c36', color: '#fbf6ef', fontFamily: 'Questrial' }}>
      <svg width="274" height="320" viewBox={LOGO_VIEWBOX}>
        <path d={LOGO_PATH} fill="#fbf6ef" fillRule="evenodd" />
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 28 }}>
        <div style={{ fontSize: 44 }}>Aflaha</div>
        <div style={{ fontSize: 72, lineHeight: 1.1, letterSpacing: '-0.02em' }}>{getT(locale)('hero.title')}</div>
      </div>
    </div>,
    { width: 1200, height: 630, fonts: [{ name: 'Questrial', data: font, weight: 400 }] },
  );
}
