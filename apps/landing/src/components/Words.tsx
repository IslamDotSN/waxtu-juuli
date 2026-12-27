import { type CSSProperties, Fragment } from 'react';

/** Titre découpé en mots, qui entrent l'un après l'autre. Il se coupe d'abord après la virgule, dans toutes les langues. */
export function Words({ text }: { text: string }) {
  let index = 0;
  return text.split(/(?<=,) /).map((part, i) => (
    <Fragment key={i}>
      {i > 0 ? ' ' : ''}
      <span className="inline-block text-balance">
        {part.split(' ').map((word, j) => (
          <Fragment key={j}>
            {j > 0 ? ' ' : ''}
            <span className="word inline-block" style={{ '--i': index++ } as CSSProperties}>
              {word}
            </span>
          </Fragment>
        ))}
      </span>
    </Fragment>
  ));
}
