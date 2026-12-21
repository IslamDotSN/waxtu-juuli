'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { sessionToken } from '@/components/Shell';
import { adminApi } from '@/lib/api';
import { Gift } from '@/lib/types';

export default function AncienCadeau() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  useEffect(() => {
    sessionToken()
      .then((token) => adminApi<Gift>(token, 'GET', `/api/admin/gifts/${id}`))
      .then((gift) => router.replace(`/coffrets/${gift.chestId}/cadeaux/${gift.id}`))
      .catch(() => router.replace('/coffrets'));
  }, [id, router]);

  return <p className="p-8 text-neutral-500">Redirection…</p>;
}
