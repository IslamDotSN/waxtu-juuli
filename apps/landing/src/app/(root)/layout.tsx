import '../globals.css';

import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { siteUrl } from '@/config/site';
import { defaultLocale } from '@/i18n/locales';
import { questrial } from '@/lib/font';

export const metadata: Metadata = { metadataBase: new URL(siteUrl), title: 'Aflaha', alternates: { canonical: '/' } };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={defaultLocale} className={questrial.variable}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
