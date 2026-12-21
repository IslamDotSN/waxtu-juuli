import { supabase } from './supabase';

/**
 * Adresse de l'API Aflaha (dossier `backend/` du dépôt), par exemple https://api.aflaha.app.
 * Sans elle, ou sans Supabase, l'app garde tout sur le téléphone comme avant.
 */
const BASE = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '') ?? '';

export const apiAvailable = !!BASE && !!supabase;

const TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Jeton de la session en cours ; Supabase le rafraîchit s'il a expiré. */
async function accessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

/** Jour de prière du téléphone, envoyé à l'API pour évaluer les cycles des Trésors. */
let prayerToday = '';

export function setPrayerToday(day: string): void {
  prayerToday = day;
}

/**
 * Appel authentifié à l'API. Lève ApiError avec le statut HTTP, ou 0 sans réseau.
 * Renvoie null pour une réponse sans contenu.
 */
export async function api<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<T | null> {
  if (!apiAvailable) throw new ApiError(0, 'API non configurée');
  const token = await accessToken();
  if (!token) throw new ApiError(401, 'Non connecté');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        ...(prayerToday ? { 'X-Aflaha-Today': prayerToday } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (e) {
    throw new ApiError(0, e instanceof Error ? e.message : 'Pas de réseau');
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) throw new ApiError(res.status, `${method} ${path} : ${res.status}`);
  // 204, ou 200 sans corps (certaines écritures Spring) : `json()` planterait sur une chaîne vide.
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}
