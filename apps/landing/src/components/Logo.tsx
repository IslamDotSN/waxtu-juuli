import { LOGO_PATH, LOGO_VIEWBOX } from './logo-path';

export function Logo({ href }: { href?: string }) {
  const mark = (
    <span className="flex items-center gap-2 text-[20px] min-[360px]:gap-2.5 min-[360px]:text-[22px] text-forest sm:gap-3 sm:text-[28px]">
      <svg aria-hidden="true" viewBox={LOGO_VIEWBOX} className="h-8 w-auto sm:h-[42px]" fill="currentColor">
        <path d={LOGO_PATH} fillRule="evenodd" />
      </svg>
      Aflaha
    </span>
  );
  return href ? (
    <a href={href} className="rounded-lg">
      {mark}
    </a>
  ) : (
    mark
  );
}
