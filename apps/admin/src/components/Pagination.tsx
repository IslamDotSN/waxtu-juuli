'use client';

import { pageCount } from '@/lib/paginate';

export default function Pagination({
  page,
  total,
  size,
  onPage,
}: {
  page: number;
  total: number;
  size: number;
  onPage: (page: number) => void;
}) {
  const pages = pageCount(total, size);
  if (total === 0) return null;
  const from = (page - 1) * size + 1;
  const to = Math.min(total, page * size);

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-neutral-500">
        {from}–{to} sur {total}
      </p>
      <div className="flex gap-2">
        <button className="border rounded-lg px-3 py-1 disabled:opacity-40" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Précédent
        </button>
        <span className="px-2 py-1">
          {page} / {pages}
        </span>
        <button className="border rounded-lg px-3 py-1 disabled:opacity-40" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Suivant
        </button>
      </div>
    </div>
  );
}
