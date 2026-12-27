'use client';

import { Flame } from 'lucide-react';
import { type ReactNode, useState } from 'react';

/** Noms de l'app. `top` place chaque prière sur la course du soleil, en pixels (grand écran). */
const PRAYERS = [
  { name: 'Fadjr', arabic: 'Fajr', top: 'md:pt-[96px]' },
  { name: 'Tisbar', arabic: 'Dhuhr', top: 'md:pt-0' },
  { name: 'Takussan', arabic: 'Asr', top: 'md:pt-[24px]' },
  { name: 'Timis', arabic: 'Maghrib', top: 'md:pt-[84px]' },
  { name: 'Guéwé', arabic: 'Isha', top: 'md:pt-[120px]' },
];
/** Passe par le centre des cinq ronds : x en % de la largeur, y = `top` + 32. */
const ARC = 'M10 128C13.3 112 23.3 44 30 32C36.7 20 43.3 42 50 56C56.7 70 63.3 100 70 116C76.7 132 86.7 146 90 152';
const STREAK = 12;

type Props = { children: ReactNode; texts: { list: string; streak: string; counts: string[]; complete: string } };

export function DayTracker({ children, texts }: Props) {
  const [marked, setMarked] = useState([true, false, false, false, false]);
  const done = marked.filter(Boolean).length;
  const complete = done === PRAYERS.length;
  const next = marked.indexOf(false);
  /** Part du trajet parcourue, de la première à la dernière prière cochée sans interruption. */
  const travelled = Math.max(0, (complete ? PRAYERS.length : next) - 1) / (PRAYERS.length - 1);

  const toggle = (index: number) => setMarked((all) => all.map((on, i) => (i === index ? !on : on)));

  return (
    <>
      <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
        <div>{children}</div>
        <div className="flex items-center gap-4 md:w-[400px] md:shrink-0">
          <span
            key={String(complete)}
            className={`flex size-18 shrink-0 items-center justify-center rounded-full transition-colors duration-500 ${complete ? 'flare bg-sun text-forest' : 'bg-cream/10 text-sun'}`}>
            <Flame aria-hidden="true" size={34} strokeWidth={1.5} fill={complete ? 'currentColor' : 'none'} />
          </span>
          <div>
            <p className="flex items-baseline gap-2.5 text-[21px] text-cream">
              <span className="sr-only">{STREAK + (complete ? 1 : 0)}</span>
              <span aria-hidden="true" className="h-[1.1em] overflow-hidden text-[46px] leading-[1.1]">
                <span className={`block transition-transform duration-700 ease-soft ${complete ? '-translate-y-1/2' : ''}`}>
                  <span className="block">{STREAK}</span>
                  <span className="block">{STREAK + 1}</span>
                </span>
              </span>
              {texts.streak}
            </p>
            <p role="status" className="text-[17px]">
              {complete ? texts.complete : texts.counts[done]}
            </p>
          </div>
        </div>
      </div>

      <div className="relative mt-10 md:mt-14">
        {/* Grand écran : la course du soleil. */}
        {[false, true].map((lit) => (
          <svg
            key={String(lit)}
            aria-hidden="true"
            viewBox="0 0 100 184"
            preserveAspectRatio="none"
            className={`absolute inset-x-0 top-0 hidden h-[184px] w-full fill-none md:block ${lit ? 'stroke-sun transition-[clip-path] duration-700 ease-soft' : 'stroke-cream/25'}`}
            style={lit ? { clipPath: `inset(0 ${90 - travelled * 80}% 0 0)` } : undefined}>
            <path d={ARC} vectorEffect="non-scaling-stroke" strokeWidth="3" />
          </svg>
        ))}
        {/* Téléphone : la même journée, de haut en bas. */}
        <span aria-hidden="true" className="absolute top-7 bottom-7 left-[26px] w-[3px] bg-cream/25 md:hidden" />
        <span
          aria-hidden="true"
          className="absolute top-7 bottom-7 left-[26px] w-[3px] origin-top bg-sun transition-transform duration-700 ease-soft md:hidden"
          style={{ transform: `scaleY(${travelled})` }}
        />

        <ul aria-label={texts.list} className="relative grid gap-5 md:grid-cols-5 md:gap-0">
          {PRAYERS.map(({ name, arabic, top }, i) => {
            const on = marked[i];
            return (
              <li key={name} className={top}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(i)}
                  className="group flex w-full cursor-pointer items-center gap-5 rounded-2xl text-left md:flex-col md:gap-3 md:text-center">
                  <span className="relative flex size-14 shrink-0 md:size-16">
                    {i === next ? <span className="halo absolute inset-0 rounded-full border-2 border-sun" /> : null}
                    <span
                      className={`flex size-full items-center justify-center rounded-full border-2 transition duration-300 ease-soft group-hover:scale-108 group-active:scale-92 ${on ? 'border-sun bg-sun text-forest' : `bg-forest text-transparent ${i === next ? 'border-sun' : 'border-mist/50 group-hover:border-cream'}`}`}>
                      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 fill-none stroke-current" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
                        <path
                          d="M5 12.5l4.5 4.5L19 7.5"
                          pathLength={1}
                          strokeDasharray="1 1"
                          strokeDashoffset={on ? 0 : 1}
                          className="transition-[stroke-dashoffset] duration-500 ease-soft"
                        />
                      </svg>
                    </span>
                  </span>
                  <span className="flex flex-col">
                    <span className="text-[21px] leading-tight text-cream">{name}</span>
                    <span className="text-[16px]">{arabic}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
