const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;

/**
 * Campagne et origine de la visite. On ne garde que le domaine d'origine, jamais l'adresse complète.
 * `ref` est ajouté par la page `/`, car la redirection vers la langue efface l'origine réelle.
 */
export function trafficSource(search: string, referrer: string, host: string): Record<string, string> {
  const params = new URLSearchParams(search);
  const out: Record<string, string> = {};
  for (const key of UTM_KEYS) {
    const value = params.get(key);
    if (value) out[key] = value.slice(0, 100);
  }
  out.traffic_source = params.get('ref')?.slice(0, 100) || externalHost(referrer, host) || 'direct';
  return out;
}

export function externalHost(referrer: string, host: string): string | null {
  try {
    const from = new URL(referrer).host;
    return from && from !== host ? from : null;
  } catch {
    return null;
  }
}
