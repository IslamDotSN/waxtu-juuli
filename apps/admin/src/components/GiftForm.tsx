'use client';

import { FormEvent, useMemo, useState } from 'react';

import ImageField from '@/components/ImageField';
import PhonePreview from '@/components/PhonePreview';
import { blocksFromGift, BLOCK_TYPES, Chest, CONTENT_TYPES, ContentBlock, Gift } from '@/lib/types';

type Draft = Omit<Gift, 'id'> & { id?: string };

function emptyBlock(type: string): ContentBlock {
  return type === 'image' ? { type, imagePath: '' } : { type, text: '' };
}

export default function GiftForm({
  chests,
  initial,
  frozen,
  lockChest,
  onSubmit,
}: {
  chests: Chest[];
  initial?: Gift | Draft;
  frozen?: boolean;
  lockChest?: boolean;
  onSubmit: (gift: Draft) => Promise<void>;
}) {
  const [form, setForm] = useState<Draft>(() => {
    const base = initial ?? {
      chestId: '',
      title: '',
      contentType: 'reminder',
      content: '[TEST] Contenu de développement',
      arabicContent: '',
      translation: '',
      source: '',
      sourceReference: '',
      sourceUrl: '',
      pedagogicalOrder: 0,
      status: 'draft',
      excerpt: '',
      contentBlocks: [{ type: 'paragraph', text: '[TEST] Contenu de développement' }],
      illustrationPath: '',
      illustrationUrl: '',
      sourceVerified: false,
    };
    return { ...base, contentBlocks: blocksFromGift(base) };
  });
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(true);

  const blocks = form.contentBlocks;

  const setBlocks = (next: ContentBlock[]) => setForm({ ...form, contentBlocks: next });

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    [next[index], next[target]] = [next[target], next[index]];
    setBlocks(next);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await onSubmit({
        ...form,
        content: blocks.find((b) => b.text)?.text || form.content,
        arabicContent: blocks.find((b) => b.arabic)?.arabic || form.arabicContent,
        translation: blocks.find((b) => b.translation)?.translation || form.translation,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enregistrement impossible');
    }
  };

  const previewBlocks = useMemo(() => blocks, [blocks]);

  return (
    <div className="mt-4 grid lg:grid-cols-[minmax(0,36rem)_auto] gap-8 items-start">
      <form onSubmit={submit} className="grid gap-2">
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        <select
          className="border rounded-lg px-3 py-2"
          value={form.chestId}
          disabled={frozen || lockChest || Boolean(initial && 'id' in initial && initial.id)}
          onChange={(e) => setForm({ ...form, chestId: e.target.value })}>
          <option value="">Coffret</option>
          {chests.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        <input className="border rounded-lg px-3 py-2" placeholder="Titre" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input
          className="border rounded-lg px-3 py-2"
          placeholder="Extrait"
          value={form.excerpt ?? ''}
          onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
        />
        <select className="border rounded-lg px-3 py-2" value={form.contentType} onChange={(e) => setForm({ ...form, contentType: e.target.value })}>
          {CONTENT_TYPES.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
        <ImageField
          label="Illustration du cadeau"
          path={form.illustrationPath}
          url={form.illustrationUrl}
          onChange={(path, url) => setForm({ ...form, illustrationPath: path, illustrationUrl: url })}
        />
        <input className="border rounded-lg px-3 py-2" placeholder="Source" value={form.source ?? ''} onChange={(e) => setForm({ ...form, source: e.target.value })} />
        <input
          className="border rounded-lg px-3 py-2"
          placeholder="Référence"
          value={form.sourceReference ?? ''}
          onChange={(e) => setForm({ ...form, sourceReference: e.target.value })}
        />
        <input className="border rounded-lg px-3 py-2" placeholder="Lien source" value={form.sourceUrl ?? ''} onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })} />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.sourceVerified}
            onChange={(e) => setForm({ ...form, sourceVerified: e.target.checked })}
          />
          Source vérifiée
        </label>
        <input
          type="number"
          className="border rounded-lg px-3 py-2"
          placeholder="Ordre pédagogique"
          value={form.pedagogicalOrder}
          onChange={(e) => setForm({ ...form, pedagogicalOrder: Number(e.target.value) })}
        />
        <select className="border rounded-lg px-3 py-2" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
          <option value="draft">Brouillon</option>
          <option value="published">Publié</option>
          <option value="disabled">Désactivé</option>
        </select>
        <div className="mt-4 flex items-center justify-between">
          <h2 className="font-semibold">Blocs</h2>
          <select
            className="border rounded-lg px-2 py-1 text-sm"
            defaultValue=""
            disabled={frozen}
            onChange={(e) => {
              if (!e.target.value) return;
              setBlocks([...blocks, emptyBlock(e.target.value)]);
              e.target.value = '';
            }}>
            <option value="">Ajouter un bloc</option>
            {BLOCK_TYPES.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </div>
        {blocks.map((block, index) => (
          <div key={`${block.type}-${index}`} className="border rounded-xl p-3 grid gap-2 bg-white">
            <div className="flex items-center justify-between gap-2">
              <select
                className="border rounded-lg px-2 py-1 text-sm"
                value={block.type}
                disabled={frozen}
                onChange={(e) => {
                  const next = [...blocks];
                  next[index] = { ...block, type: e.target.value };
                  setBlocks(next);
                }}>
                {BLOCK_TYPES.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
              <span className="flex gap-1">
                <button type="button" className="border rounded px-2" disabled={frozen} onClick={() => move(index, -1)}>
                  ↑
                </button>
                <button type="button" className="border rounded px-2" disabled={frozen} onClick={() => move(index, 1)}>
                  ↓
                </button>
                <button
                  type="button"
                  className="border rounded px-2 text-red-700"
                  disabled={frozen}
                  onClick={() => setBlocks(blocks.filter((_, i) => i !== index))}>
                  ×
                </button>
              </span>
            </div>
            {block.type === 'image' ? (
              <ImageField
                label="Image du bloc"
                path={block.imagePath ?? ''}
                url={block.imagePath ?? ''}
                onChange={(path) => {
                  const next = [...blocks];
                  next[index] = { ...block, imagePath: path };
                  setBlocks(next);
                }}
              />
            ) : (
              <>
                <textarea
                  className="border rounded-lg px-3 py-2"
                  placeholder="Texte"
                  value={block.text ?? ''}
                  disabled={frozen}
                  onChange={(e) => {
                    const next = [...blocks];
                    next[index] = { ...block, text: e.target.value };
                    setBlocks(next);
                  }}
                />
                {['quran_verse', 'hadith', 'dua'].includes(block.type) ? (
                  <>
                    <textarea
                      className="border rounded-lg px-3 py-2"
                      placeholder="Texte arabe"
                      dir="rtl"
                      value={block.arabic ?? ''}
                      disabled={frozen}
                      onChange={(e) => {
                        const next = [...blocks];
                        next[index] = { ...block, arabic: e.target.value };
                        setBlocks(next);
                      }}
                    />
                    <textarea
                      className="border rounded-lg px-3 py-2"
                      placeholder="Traduction"
                      value={block.translation ?? ''}
                      disabled={frozen}
                      onChange={(e) => {
                        const next = [...blocks];
                        next[index] = { ...block, translation: e.target.value };
                        setBlocks(next);
                      }}
                    />
                    <input
                      className="border rounded-lg px-3 py-2"
                      placeholder="Source du bloc"
                      value={block.source ?? ''}
                      disabled={frozen}
                      onChange={(e) => {
                        const next = [...blocks];
                        next[index] = { ...block, source: e.target.value };
                        setBlocks(next);
                      }}
                    />
                    <input
                      className="border rounded-lg px-3 py-2"
                      placeholder="Référence du bloc"
                      value={block.sourceReference ?? ''}
                      disabled={frozen}
                      onChange={(e) => {
                        const next = [...blocks];
                        next[index] = { ...block, sourceReference: e.target.value };
                        setBlocks(next);
                      }}
                    />
                  </>
                ) : null}
              </>
            )}
          </div>
        ))}
        <p className="text-sm text-neutral-500">
          Un cadeau reste en brouillon tant qu’il n’a pas été relu. Les contenus de test doivent commencer par [TEST]. Un verset, un hadith ou une
          invocation ne se publie qu’avec une source vérifiée.
        </p>
        <div className="flex gap-2">
          <button className="bg-leaf text-white rounded-lg py-2 px-4" disabled={frozen}>
            Enregistrer
          </button>
          <button type="button" className="border rounded-lg py-2 px-4" onClick={() => setPreview((v) => !v)}>
            {preview ? 'Masquer l’aperçu' : 'Aperçu'}
          </button>
        </div>
      </form>
      {preview ? (
        <PhonePreview title="Aperçu mobile" background="#FAF8F1">
          <p className="mt-2 font-semibold">{form.title || 'Titre du cadeau'}</p>
          {form.excerpt ? <p className="mt-1 text-sm text-neutral-600">{form.excerpt}</p> : null}
          {form.illustrationUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={form.illustrationUrl} alt="" className="mt-3 w-full rounded-xl" />
          ) : null}
          {previewBlocks.map((block, index) => (
            <div key={`${block.type}-${index}`} className="mt-3">
              {block.type === 'heading' ? <p className="font-semibold">{block.text}</p> : null}
              {block.type === 'reflection' ? <p className="text-xs uppercase tracking-wide text-neutral-500">À méditer</p> : null}
              {block.type === 'practical_action' ? <p className="text-xs uppercase tracking-wide text-neutral-500">À mettre en pratique</p> : null}
              {block.arabic ? (
                <p className="mt-1 text-right" dir="rtl">
                  {block.arabic}
                </p>
              ) : null}
              {block.type !== 'heading' && block.text ? <p className="mt-1 whitespace-pre-wrap text-sm">{block.text}</p> : null}
              {block.translation ? <p className="mt-1 text-sm text-neutral-600">{block.translation}</p> : null}
            </div>
          ))}
        </PhonePreview>
      ) : null}
    </div>
  );
}
