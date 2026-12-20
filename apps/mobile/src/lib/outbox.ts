/**
 * File d'attente des changements à envoyer au serveur. Logique pure, testée.
 * Chaque changement vise une adresse (un jour + une prière, les réglages…) : seul le dernier compte,
 * donc un nouveau changement remplace celui qui attendait pour la même adresse.
 */
export type Op = { method: 'PUT' | 'DELETE'; path: string; body?: unknown };

export function enqueueOp(queue: Op[], op: Op): Op[] {
  return [...queue.filter((o) => o.path !== op.path), op];
}

/**
 * Erreur définitive : le serveur refuse la donnée elle-même, la renvoyer ne servira à rien.
 * Les autres (réseau, serveur indisponible, jeton expiré, trop de requêtes) sont réessayées plus tard.
 */
export function isPermanentFailure(status: number): boolean {
  return status >= 400 && status < 500 && ![401, 403, 408, 429].includes(status);
}
