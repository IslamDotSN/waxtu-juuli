'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

import Pagination from '@/components/Pagination';
import Shell, { sessionToken } from '@/components/Shell';
import { adminApi } from '@/lib/api';
import { PAGE_SIZE, paginate } from '@/lib/paginate';
import { Chest, Gift, STATUS_LABEL } from '@/lib/types';

export default function Coffrets() {
  const [chests, setChests] = useState<Chest[]>([]);
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  const load = async () => {
    const token = await sessionToken();
    setChests(await adminApi<Chest[]>(token, 'GET', '/api/admin/chests'));
    setGifts(await adminApi<Gift[]>(token, 'GET', '/api/admin/gifts'));
  };

  useEffect(() => {
    load().catch((e: Error) => setError(e.message));
  }, []);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const gift of gifts) map.set(gift.chestId, (map.get(gift.chestId) ?? 0) + 1);
    return map;
  }, [gifts]);

  const visible = chests.filter((c) => {
    const hay = `${c.title} ${c.slug}`.toLowerCase();
    return hay.includes(query.toLowerCase()) && (status === 'all' || c.status === status);
  });
  const pageItems = paginate(visible, page);

  useEffect(() => {
    setPage(1);
  }, [query, status]);

  return (
    <Shell>
      <h1 className="text-2xl font-semibold">Coffrets</h1>
      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      <form
        className="mt-4 flex flex-wrap gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setError('');
          try {
            const token = await sessionToken();
            const created = await adminApi<{ id: string }>(token, 'POST', '/api/admin/chests', {
              slug: slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
              title,
              description: '',
              status: 'draft',
            });
            setTitle('');
            setSlug('');
            window.location.href = `/coffrets/${created.id}`;
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Création impossible');
          }
        }}>
        <input className="border rounded-lg px-3 py-2" placeholder="Titre" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input className="border rounded-lg px-3 py-2" placeholder="slug" value={slug} onChange={(e) => setSlug(e.target.value)} />
        <button className="bg-leaf text-white rounded-lg px-4">Créer</button>
      </form>
      <div className="mt-4 flex flex-wrap gap-2">
        <input
          className="border rounded-lg px-3 py-2"
          placeholder="Rechercher"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select className="border rounded-lg px-3 py-2" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">Tous les statuts</option>
          <option value="draft">Brouillon</option>
          <option value="published">Publié</option>
          <option value="disabled">Désactivé</option>
        </select>
      </div>
      <div className="mt-6 bg-white rounded-2xl overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-neutral-50 text-sm text-neutral-500">
            <tr>
              <th className="p-3">Nom</th>
              <th className="p-3">Cadeaux</th>
              <th className="p-3">Statut</th>
              <th className="p-3">Distribution</th>
            </tr>
          </thead>
          <tbody>
            {pageItems.map((c) => (
              <tr key={c.id} className="border-t">
                <td className="p-3">
                  <Link href={`/coffrets/${c.id}`} className="text-leaf">
                    {c.title}
                  </Link>
                </td>
                <td className="p-3">{counts.get(c.id) ?? 0}</td>
                <td className="p-3">{STATUS_LABEL[c.status] ?? c.status}</td>
                <td className="p-3">{c.distributionEnabled ? 'Active' : 'Suspendue'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} total={visible.length} size={PAGE_SIZE} onPage={setPage} />
    </Shell>
  );
}
