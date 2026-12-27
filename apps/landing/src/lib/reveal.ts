/**
 * Apparitions au défilement. Seuls les blocs `[data-reveal]` encore sous l'écran passent en attente
 * (`wait`), puis en `seen` quand ils arrivent. Sans JavaScript, rien n'est donc jamais caché.
 */
export function startReveal() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        (target as HTMLElement).dataset.reveal = 'seen';
        observer.unobserve(target);
      }
    },
    { threshold: 0.25 },
  );
  const blocks = [...document.querySelectorAll<HTMLElement>('[data-reveal]')].filter(
    (block) => block.getBoundingClientRect().top >= innerHeight,
  );
  for (const block of blocks) {
    block.dataset.reveal = 'wait';
    observer.observe(block);
  }
  return () => {
    observer.disconnect();
    for (const block of blocks) block.dataset.reveal = '';
  };
}
