'use client';

import { useEffect, useState } from 'react';

import Shell, { sessionToken } from '@/components/Shell';
import { adminApi } from '@/lib/api';

type Dash = Record<string, number | boolean>;

export default function Dashboard() {
  const [data, setData] = useState<Dash | null>(null);

  useEffect(() => {
    sessionToken()
      .then((token) => adminApi<Dash>(token, 'GET', '/api/admin/dashboard'))
      .then(setData)
      .catch(() => undefined);
  }, []);

  const cards = [
    ['Coffrets créés', data?.chests],
    ['Coffrets publiés', data?.published_chests],
    ['Cadeaux publiés', data?.published_gifts],
    ['Cadeaux attribués', data?.awarded],
    ['Coffrets découverts', data?.discovered],
    ['Coffrets complétés', data?.completed],
    ['Attribués aujourd’hui', data?.awarded_today],
    ['Distribution', data?.distribution_open ? 'Ouverte' : 'Suspendue'],
  ];

  return (
    <Shell>
      <h1 className="text-2xl font-semibold">Tableau de bord</h1>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {cards.map(([label, value]) => (
          <div key={String(label)} className="bg-white rounded-2xl p-4">
            <p className="text-sm text-neutral-500">{label}</p>
            <p className="text-2xl mt-2">{value ?? '—'}</p>
          </div>
        ))}
      </div>
    </Shell>
  );
}
