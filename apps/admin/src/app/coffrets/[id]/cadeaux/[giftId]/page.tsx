'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import GiftForm from '@/components/GiftForm';
import Shell, { sessionToken } from '@/components/Shell';
import { adminApi } from '@/lib/api';
import { Chest, Gift } from '@/lib/types';

export default function EditCadeau() {
  const { id, giftId } = useParams<{ id: string; giftId: string }>();
  const router = useRouter();
  const [chest, setChest] = useState<Chest | null>(null);
  const [gift, setGift] = useState<Gift | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      const token = await sessionToken();
      const loaded = await adminApi<Gift>(token, 'GET', `/api/admin/gifts/${giftId}`);
      const data = await adminApi<{ chest: Chest }>(token, 'GET', `/api/admin/chests/${id}`);
      if (loaded.chestId !== id) throw new Error('Ce cadeau n’appartient pas à ce coffret');
      setGift(loaded);
      setChest(data.chest);
    })().catch((e: Error) => setError(e.message));
  }, [giftId, id]);

  if (!gift || !chest) {
    return (
      <Shell>
        <p>{error || 'Chargement…'}</p>
      </Shell>
    );
  }

  const frozen = chest.compositionFrozen;

  return (
    <Shell>
      <Link href={`/coffrets/${id}`} className="text-sm text-leaf">
        Retour au coffret
      </Link>
      <h1 className="text-2xl font-semibold mt-2">{gift.title}</h1>
      {frozen ? <p className="mt-2 text-sm text-neutral-500">Composition figée : ce cadeau ne peut plus être modifié.</p> : null}
      <GiftForm
        chests={[chest]}
        initial={gift}
        frozen={frozen}
        lockChest
        onSubmit={async (body) => {
          const token = await sessionToken();
          await adminApi(token, 'PUT', `/api/admin/gifts/${giftId}`, { ...body, chestId: chest.id });
        }}
      />
      {!frozen ? (
        <button
          className="mt-4 border border-red-300 text-red-700 rounded-lg px-3 py-2"
          onClick={async () => {
            if (!confirm('Supprimer ce cadeau jamais attribué ?')) return;
            const token = await sessionToken();
            await adminApi(token, 'DELETE', `/api/admin/gifts/${giftId}`);
            router.push(`/coffrets/${id}`);
          }}>
          Supprimer
        </button>
      ) : null}
    </Shell>
  );
}
