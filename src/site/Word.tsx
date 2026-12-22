// A word set as wide as its box in Bowlby One. Its size comes from the font's own advance widths
// (lib/flavors.ts), so it is right on the first paint. Decoration only: the words are said in text beside it.
import type { CSSProperties } from 'react';
import { ems, rows } from '../lib/flavors';

export function Word({ text, front, className = '' }: { text: string; /** The layer in front of the dish: only this letter on a wide screen, only that one on an upright one. */ front?: { wide: number; tall: number }; className?: string }) {
  const [a, b] = rows(text);
  const spaced = b !== '' && text.trim().includes(' '); // two words keep a gap when they stand on one line
  const wide = ems(a + b) + (spaced ? 0.3 : 0);
  let n = -1;
  const letters = (s: string) => [...s].map((ch) => {
    n += 1;
    const i = n;
    return <span key={i} className={!front ? 'glyph' : `glyph is-off${i === front.wide ? ' at-wide' : ''}${i === front.tall ? ' at-tall' : ''}`} style={{ '--i': i } as CSSProperties}>{ch}</span>;
  });
  return (
    <div className={`word${spaced ? ' is-spaced' : ''} ${className}`.trim()} aria-hidden="true" style={{ '--ems': wide, '--tall': Math.min(1.4, Math.max(1, wide * 0.4)) } as CSSProperties}>
      <span className="word-row" style={{ '--row': ems(a) } as CSSProperties}>{letters(a)}</span>
      {b && <span className="word-row" style={{ '--row': ems(b) } as CSSProperties}>{letters(b)}</span>}
    </div>
  );
}
