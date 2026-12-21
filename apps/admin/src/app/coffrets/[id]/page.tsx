'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';

import ColorField from '@/components/ColorField';
import ImageField from '@/components/ImageField';
import PhonePreview from '@/components/PhonePreview';
import Shell, { sessionToken } from '@/components/Shell';
import { adminApi } from '@/lib/api';
import { Chest, ChestStats, DEFAULT_CLOSED_ART, DEFAULT_OPENED_ART, Gift, STATUS_LABEL } from '@/lib/types';

const TABS = [
  ['info', 'Informations'],
  ['appearance', 'Apparence'],
  ['gifts', 'Cadeaux'],
  ['distribution', 'Distribution'],
  ['completion', 'Complétion'],
] as const;

type Tab = (typeof TABS)[number][0];

function payload(chest: Chest) {
  return {
    slug: chest.slug,
    title: chest.title,
    arabicTitle: chest.arabicTitle,
    description: chest.description,
    coverImageUrl: chest.closedImagePath || chest.coverImageUrl,
    quranReference: chest.quranReference,
    completionContent: chest.completionContent,
    status: chest.status,
    distributionEnabled: chest.distributionEnabled,
    distributionWeight: chest.distributionWeight,
    primaryColor: chest.primaryColor,
    secondaryColor: chest.secondaryColor,
    backgroundColor: chest.backgroundColor,
    closedImagePath: chest.closedImagePath,
    openedImagePath: chest.openedImagePath,
    completedImagePath: chest.completedImagePath,
    backgroundImagePath: chest.backgroundImagePath,
  };
}

export default function EditCoffret() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('info');
  const [chest, setChest] = useState<Chest | null>(null);
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [used, setUsed] = useState(false);
  const [stats, setStats] = useState<ChestStats | null>(null);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<'closed' | 'opened' | 'completed'>('closed');
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const load = async () => {
    const token = await sessionToken();
    const data = await adminApi<{ chest: Chest; gifts: Gift[]; used: boolean; stats: ChestStats }>(
      token,
      'GET',
      `/api/admin/chests/${id}`,
    );
    setChest(data.chest);
    setGifts(data.gifts);
    setUsed(data.used);
    setStats(data.stats);
  };

  useEffect(() => {
    load().catch((e: Error) => setError(e.message));
  }, [id]);

  if (!chest) {
    return (
      <Shell>
        <p>{error || 'Chargement…'}</p>
      </Shell>
    );
  }

  const frozen = chest.compositionFrozen || used;
  const closedArt = chest.closedImageUrl || DEFAULT_CLOSED_ART;
  const openedArt = chest.openedImageUrl || DEFAULT_OPENED_ART;
  const completedArt = chest.completedImageUrl || openedArt;

  const save = async (e?: FormEvent) => {
    e?.preventDefault();
    setError('');
    try {
      const token = await sessionToken();
      await adminApi(token, 'PUT', `/api/admin/chests/${id}`, payload(chest));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enregistrement impossible');
    }
  };

  const reorder = async (from: number, to: number) => {
    if (from === to || frozen) return;
    const next = [...gifts];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setGifts(next);
    const token = await sessionToken();
    await adminApi(token, 'PUT', `/api/admin/chests/${id}/order`, { giftIds: next.map((g) => g.id) });
    await load();
  };

  return (
    <Shell>
      <h1 className="text-2xl font-semibold">{chest.title}</h1>
      {frozen ? <p className="mt-2 text-sm text-neutral-500">Composition figée : ce coffret a déjà été attribué.</p> : null}
      {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
      {stats ? (
        <div className="mt-4 grid sm:grid-cols-4 gap-3">
          {[
            ['Cadeaux', stats.gifts],
            ['Découvertes', stats.discovered],
            ['Complétés', stats.completed],
            ['Attributions', stats.awarded],
          ].map(([label, value]) => (
            <div key={String(label)} className="bg-white rounded-2xl p-4">
              <p className="text-sm text-neutral-500">{label}</p>
              <p className="text-xl mt-1">{value}</p>
            </div>
          ))}
        </div>
      ) : null}
      <div className="mt-6 flex flex-wrap gap-2">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            className={`rounded-full px-4 py-2 text-sm ${tab === key ? 'bg-leaf text-white' : 'bg-white border'}`}
            onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'info' ? (
        <form onSubmit={save} className="mt-4 grid gap-3 max-w-xl">
          <input className="border rounded-lg px-3 py-2" value={chest.slug} onChange={(e) => setChest({ ...chest, slug: e.target.value })} />
          <input className="border rounded-lg px-3 py-2" value={chest.title} onChange={(e) => setChest({ ...chest, title: e.target.value })} />
          <input
            className="border rounded-lg px-3 py-2"
            placeholder="Titre arabe"
            dir="rtl"
            value={chest.arabicTitle ?? ''}
            onChange={(e) => setChest({ ...chest, arabicTitle: e.target.value })}
          />
          <textarea
            className="border rounded-lg px-3 py-2"
            value={chest.description}
            onChange={(e) => setChest({ ...chest, description: e.target.value })}
          />
          <input
            className="border rounded-lg px-3 py-2"
            placeholder="Référence coranique"
            value={chest.quranReference ?? ''}
            onChange={(e) => setChest({ ...chest, quranReference: e.target.value })}
          />
          <button className="bg-leaf text-white rounded-lg py-2">Enregistrer</button>
        </form>
      ) : null}

      {tab === 'appearance' ? (
        <div className="mt-4 grid lg:grid-cols-[minmax(0,28rem)_auto] gap-8 items-start">
          <form onSubmit={save} className="grid gap-4">
            <ColorField label="Couleur principale" value={chest.primaryColor} onChange={(primaryColor) => setChest({ ...chest, primaryColor })} />
            <ColorField label="Couleur secondaire" value={chest.secondaryColor} onChange={(secondaryColor) => setChest({ ...chest, secondaryColor })} />
            <ColorField
              label="Couleur de fond"
              value={chest.backgroundColor}
              onChange={(backgroundColor) => setChest({ ...chest, backgroundColor })}
            />
            <ImageField
              label="Coffret fermé"
              path={chest.closedImagePath}
              url={chest.closedImageUrl}
              fallback={DEFAULT_CLOSED_ART}
              onChange={(closedImagePath, closedImageUrl) => setChest({ ...chest, closedImagePath, closedImageUrl, coverImageUrl: closedImageUrl })}
            />
            <ImageField
              label="Coffret ouvert"
              path={chest.openedImagePath}
              url={chest.openedImageUrl}
              fallback={DEFAULT_OPENED_ART}
              onChange={(openedImagePath, openedImageUrl) => setChest({ ...chest, openedImagePath, openedImageUrl })}
            />
            <ImageField
              label="Coffret complété"
              path={chest.completedImagePath}
              url={chest.completedImageUrl}
              fallback={DEFAULT_OPENED_ART}
              onChange={(completedImagePath, completedImageUrl) => setChest({ ...chest, completedImagePath, completedImageUrl })}
            />
            <ImageField
              label="Fond"
              path={chest.backgroundImagePath}
              url={chest.backgroundImageUrl}
              onChange={(backgroundImagePath, backgroundImageUrl) => setChest({ ...chest, backgroundImagePath, backgroundImageUrl })}
            />
            <button className="bg-leaf text-white rounded-lg py-2">Enregistrer</button>
          </form>
          <div className="grid gap-3">
            <div className="flex gap-2">
              {(['closed', 'opened', 'completed'] as const).map((state) => (
                <button
                  key={state}
                  type="button"
                  className={`rounded-full px-3 py-1 text-sm ${preview === state ? 'bg-night text-white' : 'bg-white border'}`}
                  onClick={() => setPreview(state)}>
                  {state === 'closed' ? 'Fermé' : state === 'opened' ? 'Ouvert' : 'Complété'}
                </button>
              ))}
            </div>
            <PhonePreview title="Aperçu mobile" background={chest.backgroundColor}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview === 'closed' ? closedArt : preview === 'opened' ? openedArt : completedArt}
                alt=""
                className="mt-4 mx-auto h-40 object-contain"
              />
              <p className="mt-3 text-center text-xl font-semibold" style={{ color: chest.primaryColor || '#214C3B' }}>
                {chest.title}
              </p>
              {chest.arabicTitle ? (
                <p className="mt-1 text-center" dir="rtl" style={{ color: chest.secondaryColor || '#C3A56D' }}>
                  {chest.arabicTitle}
                </p>
              ) : null}
              <p className="mt-2 text-sm text-center">{chest.description}</p>
            </PhonePreview>
          </div>
        </div>
      ) : null}

      {tab === 'gifts' ? (
        <div className="mt-4 grid lg:grid-cols-[minmax(0,36rem)_auto] gap-8 items-start">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Cadeaux</h2>
              {!frozen ? (
                <Link href={`/coffrets/${id}/cadeaux/nouveau`} className="text-leaf text-sm">
                  Ajouter un cadeau
                </Link>
              ) : null}
            </div>
            <ul className="mt-2 bg-white rounded-2xl">
              {gifts.map((g, index) => (
                <li
                  key={g.id}
                  draggable={!frozen}
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex == null) return;
                    reorder(dragIndex, index).catch((err: Error) => setError(err.message));
                    setDragIndex(null);
                  }}
                  className="p-3 border-t first:border-0 flex items-center justify-between gap-3 cursor-grab">
                  <Link href={`/coffrets/${id}/cadeaux/${g.id}`} className="text-leaf">
                    {g.pedagogicalOrder}. {g.title} · {STATUS_LABEL[g.status] ?? g.status}
                  </Link>
                  <span className="text-xs text-neutral-400">{frozen ? '' : 'Glisser'}</span>
                </li>
              ))}
            </ul>
          </div>
          <PhonePreview title="Aperçu mobile" background={chest.backgroundColor}>
            <p className="mt-3 font-semibold">{chest.title}</p>
            <ul className="mt-3 text-sm grid gap-2">
              {gifts.map((g) => (
                <li key={g.id} className="rounded-xl bg-white/80 px-3 py-2">
                  {g.title}
                </li>
              ))}
            </ul>
          </PhonePreview>
        </div>
      ) : null}

      {tab === 'distribution' ? (
        <form onSubmit={save} className="mt-4 grid gap-3 max-w-xl">
          <label className="text-sm">
            Pondération
            <input
              type="number"
              step="0.1"
              min="0.1"
              className="mt-1 w-full border rounded-lg px-3 py-2"
              value={chest.distributionWeight}
              onChange={(e) => setChest({ ...chest, distributionWeight: Number(e.target.value) })}
            />
          </label>
          <select
            className="border rounded-lg px-3 py-2"
            value={chest.status}
            disabled={frozen}
            onChange={(e) => setChest({ ...chest, status: e.target.value })}>
            <option value="draft">Brouillon</option>
            <option value="published">Publié</option>
            <option value="disabled">Désactivé</option>
          </select>
          <p className="text-sm text-neutral-500">
            La limite de reprise se règle dans la configuration globale : elle borne le nombre de cadeaux attribués par compte à chaque chargement.
          </p>
          <button className="bg-leaf text-white rounded-lg py-2">Enregistrer</button>
          <button
            type="button"
            className="border rounded-lg px-3 py-2"
            onClick={async () => {
              const token = await sessionToken();
              await adminApi(token, 'POST', `/api/admin/chests/${id}/${chest.distributionEnabled ? 'suspend' : 'resume'}`);
              await load();
            }}>
            {chest.distributionEnabled ? 'Suspendre la distribution' : 'Réactiver la distribution'}
          </button>
          {!frozen && (chest.status === 'draft' || chest.status === 'disabled') ? (
            <button
              type="button"
              className="border border-red-300 text-red-700 rounded-lg px-3 py-2"
              onClick={async () => {
                if (!confirm('Supprimer ce coffret jamais attribué ?')) return;
                const token = await sessionToken();
                await adminApi(token, 'DELETE', `/api/admin/chests/${id}`);
                router.push('/coffrets');
              }}>
              Supprimer
            </button>
          ) : null}
        </form>
      ) : null}

      {tab === 'completion' ? (
        <div className="mt-4 grid lg:grid-cols-[minmax(0,28rem)_auto] gap-8 items-start">
          <form onSubmit={save} className="grid gap-3">
            <textarea
              className="border rounded-lg px-3 py-2 min-h-40"
              placeholder="Rappel de synthèse"
              value={chest.completionContent ?? ''}
              onChange={(e) => setChest({ ...chest, completionContent: e.target.value })}
            />
            <ImageField
              label="Image du coffret complété"
              path={chest.completedImagePath}
              url={chest.completedImageUrl}
              fallback={DEFAULT_OPENED_ART}
              onChange={(completedImagePath, completedImageUrl) => setChest({ ...chest, completedImagePath, completedImageUrl })}
            />
            <button className="bg-leaf text-white rounded-lg py-2">Enregistrer</button>
          </form>
          <PhonePreview title="Aperçu mobile" background={chest.backgroundColor}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={completedArt} alt="" className="mt-4 mx-auto h-40 object-contain" />
            <p className="mt-3 font-semibold">Rappel complet</p>
            <p className="mt-2 text-sm whitespace-pre-wrap">{chest.completionContent || 'Le texte de synthèse apparaîtra ici.'}</p>
          </PhonePreview>
        </div>
      ) : null}
    </Shell>
  );
}
