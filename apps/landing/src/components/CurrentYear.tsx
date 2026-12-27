'use client';

import { useEffect, useState } from 'react';

/** Le site est statique : l'année est corrigée dans le navigateur si elle a changé depuis la mise en ligne. */
export function CurrentYear({ built }: { built: number }) {
  const [year, setYear] = useState(built);
  useEffect(() => setYear(new Date().getFullYear()), []);
  return year;
}
