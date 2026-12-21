'use client';

import { FormEvent, useEffect, useState } from 'react';

import Shell, { sessionToken } from '@/components/Shell';
import { adminApi } from '@/lib/api';
import { Settings } from '@/lib/types';

function toLocal(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 16);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromLocal(value: string): string {
  if (!value) return '';
  return new Date(value).toISOString();
}

export default function Configuration() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    sessionToken()
      .then((token) => adminApi<Settings>(token, 'GET', '/api/admin/settings'))
      .then(setSettings)
      .catch((e: Error) => setError(e.message));
  }, []);

  if (!settings) {
    return (
      <Shell>
        <p>{error || 'Chargement…'}</p>
      </Shell>
    );
  }

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSaved(false);
    try {
      const token = await sessionToken();
      await adminApi(token, 'PUT', '/api/admin/settings', {
        ...settings,
        suspendFrom: fromLocal(toLocal(settings.suspendFrom)),
        suspendUntil: fromLocal(toLocal(settings.suspendUntil)),
        awardBatchLimit: settings.awardBatchLimit && settings.awardBatchLimit > 0 ? settings.awardBatchLimit : 0,
      });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enregistrement impossible');
    }
  };

  return (
    <Shell>
      <h1 className="text-2xl font-semibold">Configuration de la distribution</h1>
      <div className="mt-4 grid gap-3 max-w-xl text-sm text-neutral-600">
        <p>Désactiver un coffret jamais attribué le retire du catalogue.</p>
        <p>Suspendre un coffret bloque ses nouveaux cadeaux, sans retirer ceux déjà acquis.</p>
        <p>La suspension globale interrompt toute nouvelle attribution dans Aflaha.</p>
      </div>
      <form onSubmit={save} className="mt-6 grid gap-4 max-w-xl">
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        {saved ? <p className="text-sm text-leaf">Configuration enregistrée.</p> : null}
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.distributionEnabled}
            onChange={(e) => setSettings({ ...settings, distributionEnabled: e.target.checked })}
          />
          Autoriser les nouvelles attributions
        </label>
        <label>
          Durée du cycle
          <input
            type="number"
            min={1}
            className="mt-1 w-full border rounded-lg px-3 py-2"
            value={settings.cycleDays}
            onChange={(e) => setSettings({ ...settings, cycleDays: Number(e.target.value) })}
          />
        </label>
        <label>
          Suspension à partir de
          <input
            type="datetime-local"
            className="mt-1 w-full border rounded-lg px-3 py-2"
            value={toLocal(settings.suspendFrom)}
            onChange={(e) => setSettings({ ...settings, suspendFrom: e.target.value || null })}
          />
        </label>
        <label>
          Reprise
          <input
            type="datetime-local"
            className="mt-1 w-full border rounded-lg px-3 py-2"
            value={toLocal(settings.suspendUntil)}
            onChange={(e) => setSettings({ ...settings, suspendUntil: e.target.value || null })}
          />
        </label>
        <label>
          Limite de reprise
          <input
            type="number"
            min={0}
            className="mt-1 w-full border rounded-lg px-3 py-2"
            value={settings.awardBatchLimit ?? 0}
            onChange={(e) => setSettings({ ...settings, awardBatchLimit: Number(e.target.value) })}
          />
        </label>
        <p className="text-sm text-neutral-500">
          0 = pas de limite. Sinon, à chaque chargement, un compte ne reçoit que ce nombre de cadeaux en attente. Le reste des cycles attend le
          chargement suivant.
        </p>
        <label>
          Pondérations (JSON)
          <textarea
            className="mt-1 w-full border rounded-lg px-3 py-2 font-mono text-sm"
            rows={6}
            value={settings.weightsJson}
            onChange={(e) => setSettings({ ...settings, weightsJson: e.target.value })}
          />
        </label>
        <p className="text-sm text-neutral-500">
          Les coffrets et cadeaux déjà acquis restent accessibles. Les cycles validés pendant une suspension restent en
          attente.
        </p>
        <button className="bg-leaf text-white rounded-lg py-2">Enregistrer</button>
      </form>
    </Shell>
  );
}
