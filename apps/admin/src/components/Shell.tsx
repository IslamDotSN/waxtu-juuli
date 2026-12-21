'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode, useEffect, useState } from 'react';

import { adminApi } from '@/lib/api';
import { supabase } from '@/lib/supabase';

const NAV = [
  ['/', 'Tableau de bord'],
  ['/coffrets', 'Coffrets'],
  ['/historique', 'Historique des attributions'],
  ['/configuration', 'Configuration'],
] as const;

function navActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      if (!supabase) {
        setError('Configurer NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY');
        return;
      }
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        router.replace('/connexion');
        return;
      }
      try {
        let me = await adminApi<{ role: string }>(data.session.access_token, 'GET', '/api/me');
        if (me.role !== 'admin') {
          await new Promise((resolve) => setTimeout(resolve, 400));
          me = await adminApi<{ role: string }>(data.session.access_token, 'GET', '/api/me');
        }
        if (me.role !== 'admin') {
          setError('Ce compte n’est pas administrateur.');
          return;
        }
        setReady(true);
      } catch {
        setError('Impossible de vérifier le rôle administrateur.');
      }
    })();
  }, [router]);

  if (error) return <p className="p-8 text-red-700">{error}</p>;
  if (!ready) return <p className="p-8 text-neutral-500">Chargement…</p>;

  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-night text-white md:w-64 p-6">
        <p className="text-gold text-sm">aflaha · Administration</p>
        <nav className="mt-8 flex flex-col gap-2">
          {NAV.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className={`rounded-lg px-3 py-2 ${navActive(pathname, href) ? 'bg-white/15' : 'hover:bg-white/10'}`}>
              {label}
            </Link>
          ))}
        </nav>
        <button
          className="mt-8 text-sm text-white/70"
          onClick={async () => {
            await supabase?.auth.signOut();
            router.replace('/connexion');
          }}>
          Déconnexion
        </button>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}

export async function sessionToken(): Promise<string> {
  const { data } = await supabase!.auth.getSession();
  if (!data.session) throw new Error('Non connecté');
  return data.session.access_token;
}
