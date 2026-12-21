'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';

function Callback() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      if (!supabase) {
        setError('Supabase n’est pas configuré.');
        return;
      }
      const description = params.get('error_description');
      if (description) {
        setError(description);
        return;
      }
      const code = params.get('code');
      if (!code) {
        setError('Code de connexion manquant');
        return;
      }
      const { error: exchanged } = await supabase.auth.exchangeCodeForSession(code);
      if (exchanged) {
        setError(exchanged.message || 'La connexion n’a pas marché. Réessaie.');
        return;
      }
      router.replace('/');
    })();
  }, [params, router]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <p className={error ? 'text-red-700' : 'text-neutral-500'}>{error || 'Connexion…'}</p>
    </div>
  );
}

export default function AuthCallback() {
  return (
    <Suspense fallback={<p className="p-8 text-neutral-500">Connexion…</p>}>
      <Callback />
    </Suspense>
  );
}
