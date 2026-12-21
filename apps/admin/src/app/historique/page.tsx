'use client';

import { useEffect, useState } from 'react';

import Pagination from '@/components/Pagination';
import Shell, { sessionToken } from '@/components/Shell';
import { adminApi } from '@/lib/api';
import { PAGE_SIZE, paginate } from '@/lib/paginate';

type Award = { id: string; gift_title: string; chest_title: string; awarded_at: string; user_id: string };
type Audit = { id: string; action: string; entity_type: string; entity_id: string; created_at: string };

export default function Historique() {
  const [rows, setRows] = useState<Award[]>([]);
  const [audit, setAudit] = useState<Audit[]>([]);
  const [awardPage, setAwardPage] = useState(1);
  const [auditPage, setAuditPage] = useState(1);

  useEffect(() => {
    sessionToken()
      .then(async (token) => {
        setRows(await adminApi<Award[]>(token, 'GET', '/api/admin/awards'));
        setAudit(await adminApi<Audit[]>(token, 'GET', '/api/admin/audit'));
      })
      .catch(() => undefined);
  }, []);

  return (
    <Shell>
      <h1 className="text-2xl font-semibold">Historique des attributions</h1>
      <ul className="mt-6 bg-white rounded-2xl">
        {paginate(rows, awardPage).map((r) => (
          <li key={r.id} className="p-3 border-t first:border-0">
            {r.chest_title} · {r.gift_title} · {r.awarded_at}
          </li>
        ))}
      </ul>
      <Pagination page={awardPage} total={rows.length} size={PAGE_SIZE} onPage={setAwardPage} />
      <h2 className="mt-10 text-xl font-semibold">Journal d’administration</h2>
      <ul className="mt-4 bg-white rounded-2xl">
        {paginate(audit, auditPage).map((r) => (
          <li key={r.id} className="p-3 border-t first:border-0 text-sm">
            {r.created_at} · {r.action} · {r.entity_type} · {r.entity_id}
          </li>
        ))}
      </ul>
      <Pagination page={auditPage} total={audit.length} size={PAGE_SIZE} onPage={setAuditPage} />
    </Shell>
  );
}
