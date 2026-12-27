import QRCode from 'qrcode';

import { publicUrl } from '@/config/site';
import type { T } from '@/i18n/translator';

/** QR code dessiné à la construction du site. Absent tant que l'adresse publique n'est pas configurée. */
export async function QrCode({ t }: { t: T }) {
  if (!publicUrl) return null;
  const svg = await QRCode.toString(`${publicUrl}/?utm_source=landing&utm_medium=qr`, {
    type: 'svg',
    margin: 0,
    errorCorrectionLevel: 'M',
    color: { dark: '#074c36', light: '#0000' },
  });
  return (
    <div data-qr className="hidden items-center gap-5 lg:flex">
      <div
        role="img"
        aria-label={t('stores.qrAlt')}
        className="size-28 shrink-0 rounded-xl bg-white p-2.5"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <p className="max-w-60 text-[17px] leading-snug">{t('stores.qr')}</p>
    </div>
  );
}
