'use client';

import { useState } from 'react';

import { sessionToken } from '@/components/Shell';
import { adminUpload } from '@/lib/api';

export default function ImageField({
  label,
  path,
  url,
  fallback,
  onChange,
}: {
  label: string;
  path: string | null;
  url: string | null;
  fallback?: string;
  onChange: (path: string, url: string) => void;
}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const preview = url || fallback || '';

  return (
    <div className="grid gap-2">
      <p className="text-sm">{label}</p>
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="h-28 w-28 object-contain rounded-xl bg-neutral-50 border" />
      ) : (
        <div className="h-28 w-28 rounded-xl bg-neutral-50 border" />
      )}
      <p className="text-xs text-neutral-500 break-all">{path || 'Illustration par défaut'}</p>
      <input
        type="file"
        accept="image/png,image/webp"
        disabled={busy}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          setError('');
          setBusy(true);
          try {
            const token = await sessionToken();
            const stored = await adminUpload(token, file);
            onChange(stored.path, stored.url);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Import impossible');
          } finally {
            setBusy(false);
          }
        }}
      />
      {path ? (
        <button type="button" className="text-sm text-left text-neutral-500" onClick={() => onChange('', '')}>
          Retirer l’image
        </button>
      ) : null}
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
