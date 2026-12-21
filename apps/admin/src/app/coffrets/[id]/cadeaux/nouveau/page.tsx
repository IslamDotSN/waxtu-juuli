'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import GiftForm from '@/components/GiftForm';
import Shell, { sessionToken } from '@/components/Shell';
import { adminApi } from '@/lib/api';
import { Chest, emptyGift } from '@/lib/types';

export default function NouveauCadeau() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [chest, setChest] = useState<Chest | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    sessionToken()
      .then((token) => adminApi<{ chest: Chest }>(token, 'GET', `/api/admin/chests/${id}`))
      .then((data) => setChest(data.chest))
      .catch((e: Error) => setError(e.message));
  }, [id]);

  if (!chest) {
    return (
      <Shell>
        <p>{error || 'Chargement…'}</p>
      </Shell>
    );
  }

  return (
    <Shell>
      <Link href={`/coffrets/${id}`} className="text-sm text-leaf">
        Retour au coffret
      </Link>
      <h1 className="text-2xl font-semibold mt-2">Nouveau cadeau · {chest.title}</h1>
      <GiftForm
        chests={[chest]}
        lockChest
        initial={{ id: '', ...emptyGift(chest.id) }}
        onSubmit={async (gift) => {
          const token = await sessionToken();
          const created = await adminApi<{ id: string }>(token, 'POST', '/api/admin/gifts', { ...gift, chestId: chest.id });
          router.push(`/coffrets/${id}/cadeaux/${created.id}`);
        }}
      />
    </Shell>
  );
}
