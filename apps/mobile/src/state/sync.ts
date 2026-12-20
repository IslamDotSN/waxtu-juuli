import { api, ApiError } from '@/lib/api';
import type { ReflectionLog } from '@/lib/habits';
import { enqueueOp, isPermanentFailure, Op } from '@/lib/outbox';
import type { PrayerLog } from '@/lib/streaks';

import { loadJSON, saveJSON } from './storage';

/** Ce que le serveur garde pour un compte (voir backend/…/state/AppState.java). */
export type ServerState = {
  log: PrayerLog;
  reflections: ReflectionLog;
  settings?: Record<string, unknown> | null;
  place?: { latitude: number; longitude: number; city: string | null } | null;
};

/** Changements en attente, liés au compte qui les a faits. */
type Outbox = { user: string | null; ops: Op[] };

// Une seule opération sur la file à la fois : lecture, modification et envoi ne se chevauchent pas.
let chain: Promise<unknown> = Promise.resolve();
function serial<T>(task: () => Promise<T>): Promise<T> {
  const next = chain.then(task, task);
  chain = next.catch(() => undefined);
  return next;
}

async function readOutbox(user: string): Promise<Op[]> {
  const box = await loadJSON<Outbox>('outbox', { user: null, ops: [] });
  // Changements d'un autre compte (déconnexion puis autre connexion) : on ne les envoie pas à celui-ci.
  return box.user === user ? box.ops : [];
}

/** Ajoute un changement à envoyer, puis tente l'envoi. */
export function push(user: string, op: Op): Promise<boolean> {
  return serial(async () => {
    const ops = enqueueOp(await readOutbox(user), op);
    await saveJSON('outbox', { user, ops } satisfies Outbox);
    return send(user, ops);
  });
}

/** Envoie ce qui attend. Renvoie vrai si la file est vide à la fin. */
export function flush(user: string): Promise<boolean> {
  return serial(async () => send(user, await readOutbox(user)));
}

async function send(user: string, ops: Op[]): Promise<boolean> {
  let rest = ops;
  while (rest.length) {
    const [op] = rest;
    try {
      await api(op.method, op.path, op.body);
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      if (!isPermanentFailure(status)) break;
      console.warn('Changement refusé par le serveur, abandonné', op.path, status);
    }
    rest = rest.slice(1);
  }
  await saveJSON('outbox', { user, ops: rest } satisfies Outbox);
  return rest.length === 0;
}

/** Données du téléphone à verser dans le compte à la première connexion. */
export type LocalSnapshot = {
  log: PrayerLog;
  reflections: ReflectionLog;
  settings: Record<string, unknown> | null;
  place: ServerState['place'];
};

/**
 * Récupère l'état du compte. À la toute première connexion sur ce téléphone, les données déjà saisies
 * sans compte sont d'abord ajoutées au compte (le serveur ne remplace rien de ce qu'il a déjà).
 * Renvoie null sans réseau, ou si des changements locaux n'ont pas pu partir : on garde alors le téléphone tel quel.
 */
export async function pull(user: string, local: () => LocalSnapshot): Promise<ServerState | null> {
  if (!(await flush(user))) return null;
  const syncedUser = await loadJSON<string | null>('syncedUser', null);
  try {
    const state =
      syncedUser === null
        ? await api<ServerState>('POST', '/api/state/import', local())
        : await api<ServerState>('GET', '/api/state');
    await saveJSON('syncedUser', user);
    return state;
  } catch {
    return null;
  }
}

/** Supprime les données du compte sur le serveur. */
export async function deleteAccount(): Promise<void> {
  await api('DELETE', '/api/me');
  await saveJSON('outbox', { user: null, ops: [] } satisfies Outbox);
  await saveJSON('syncedUser', null);
}
