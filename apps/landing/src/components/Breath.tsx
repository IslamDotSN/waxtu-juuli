import { Heart } from 'lucide-react';
import type { CSSProperties } from 'react';

const RINGS = ['size-64 bg-forest/5', 'size-46 bg-forest/8', 'size-30 bg-forest/12'];

/** Visuel du khushu tant que sa capture n'existe pas : des cercles qui respirent lentement. */
export function Breath({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={`${className} relative flex h-90 items-center justify-center overflow-hidden rounded-[28px]`}>
      {RINGS.map((ring, i) => (
        <span key={ring} className={`breath absolute rounded-full ${ring}`} style={{ '--i': RINGS.length - i } as CSSProperties} />
      ))}
      <span className="relative flex size-18 items-center justify-center rounded-full bg-forest text-cream">
        <Heart size={30} strokeWidth={1.5} />
      </span>
    </div>
  );
}
