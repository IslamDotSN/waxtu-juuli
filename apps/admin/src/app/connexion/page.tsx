'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';

import { supabase } from '@/lib/supabase';

export default function Connexion() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const oauth = async (provider: 'google' | 'facebook' | 'apple') => {
    if (!supabase) {
      setError('Supabase n’est pas configuré.');
      return;
    }
    setError('');
    setBusy(true);
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (err) {
      setBusy(false);
      setError(err.message);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setError('Supabase n’est pas configuré.');
      return;
    }
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) {
      setError(err.message);
      return;
    }
    router.replace('/');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-sm">
        <p className="text-leaf text-sm">aflaha · Administration</p>
        <h1 className="text-2xl font-semibold mt-1">Connexion</h1>
        <p className="mt-3 text-sm text-neutral-500">
          Utilise le même compte que dans l’app. Google, Facebook ou Apple suffisent : aucun mot de passe n’est
          nécessaire.
        </p>
        <div className="mt-6 grid gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => oauth('google')}
            className="w-full border rounded-lg py-2">
            Continuer avec Google
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => oauth('facebook')}
            className="w-full bg-[#1877f2] text-white rounded-lg py-2">
            Continuer avec Facebook
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => oauth('apple')}
            className="w-full bg-black text-white rounded-lg py-2">
            Continuer avec Apple
          </button>
        </div>
        <form onSubmit={submit} className="mt-6 border-t pt-4">
          <p className="text-sm text-neutral-500">Ou avec un e-mail et un mot de passe, si le compte en a un.</p>
          <label className="block mt-4 text-sm">E-mail</label>
          <input className="mt-1 w-full border rounded-lg px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label className="block mt-4 text-sm">Mot de passe</label>
          <input
            type="password"
            className="mt-1 w-full border rounded-lg px-3 py-2"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button className="mt-4 w-full bg-leaf text-white rounded-lg py-2">Entrer</button>
        </form>
        {error ? <p className="text-red-700 text-sm mt-3">{error}</p> : null}
      </div>
    </div>
  );
}
