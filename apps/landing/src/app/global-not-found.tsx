import './globals.css';

import type { Metadata } from 'next';

import { LanguageLinks } from '@/components/LanguageLinks';
import { questrial } from '@/lib/font';

export const metadata: Metadata = { title: 'Aflaha', robots: { index: false } };

export default function NotFound() {
  return (
    <html lang="fr" className={questrial.variable}>
      <body className="font-sans">
        <LanguageLinks />
      </body>
    </html>
  );
}
