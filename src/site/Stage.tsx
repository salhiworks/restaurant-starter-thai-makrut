// The first screen: one flavor at a time. A giant word, a dish from the menu standing in it, and
// the dish's own price and Add button. The jars on the counter (Layout) bring in the other three.
import { useEffect, useRef, useState, type CSSProperties, type TouchEvent } from 'react';
import type { MenuItem } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { FLAVORS, sameName, type Flavor } from '../lib/flavors';
import { price } from '../lib/format';
import { itemImage } from '../lib/images';
import { menu } from '../lib/store';
import { Cutout } from './Dish';
import { StatusLine } from './StatusLine';
import { MenuLink, useUi } from './ui';
import { Word } from './Word';

/** How wide the dish is drawn; index.html's preload repeats it. */
export const STAGE_SIZES = '(max-aspect-ratio: 1/1) 100vw, 58vw';

/** The flavor's words and dish, as the owner wrote them. */
export function useFlavors(): Record<Flavor, { word: string; thai: string; dish: string; line: string; image: ReturnType<ReturnType<typeof useContent>['image']> }> {
  const c = useContent();
  return {
    sour: { word: c.text('sour.word'), thai: c.text('sour.thai'), dish: c.text('sour.dish'), line: c.text('sour.line'), image: c.image('sour.image') },
    salty: { word: c.text('salty.word'), thai: c.text('salty.thai'), dish: c.text('salty.dish'), line: c.text('salty.line'), image: c.image('salty.image') },
    hot: { word: c.text('hot.word'), thai: c.text('hot.thai'), dish: c.text('hot.dish'), line: c.text('hot.line'), image: c.image('hot.image') },
    sweet: { word: c.text('sweet.word'), thai: c.text('sweet.thai'), dish: c.text('sweet.dish'), line: c.text('sweet.line'), image: c.image('sweet.image') },
  };
}

/**
 * The one letter that passes in front of the dish, so the two lock together; counted from the end of
 * the word, on wide and on upright screens. The rest stand behind it. Where the dish stands is in styles.css.
 */
const FRONT: Record<Flavor, { wide: number; tall: number; picture: string }> = {
  sour: { wide: 1, tall: 1, picture: 'som-tam' }, salty: { wide: 2, tall: 1, picture: 'pad-see-ew' }, hot: { wide: 3, tall: 1, picture: 'kra-pao' }, sweet: { wide: 2, tall: 1, picture: 'mango-sticky-rice' },
};

export function Stage({ flavor, onFlavor }: { flavor: Flavor; onFlavor(f: Flavor): void }) {
  const c = useContent();
  const all = useFlavors();
  const { ordering } = useReadable(menu);
  const headline = c.text('stage.headline');
  // The scene on its way out keeps moving while the next one lands.
  const [leaving, setLeaving] = useState<Flavor | null>(null);
  const [moved, setMoved] = useState(false);
  const last = useRef(flavor);
  useEffect(() => {
    if (last.current === flavor) return;
    setMoved(true);
    setLeaving(last.current);
    last.current = flavor;
    const t = window.setTimeout(() => setLeaving(null), 420);
    return () => window.clearTimeout(t);
  }, [flavor]);

  // A sideways swipe changes the flavor too (the jars do the same for everyone else).
  const touch = useRef<{ x: number; y: number } | null>(null);
  const start = (e: TouchEvent) => { const t = e.touches[0]; touch.current = t && e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null; };
  const end = (e: TouchEvent) => {
    const a = touch.current; const t = e.changedTouches[0];
    touch.current = null;
    if (!a || !t) return;
    const dx = t.clientX - a.x, dy = t.clientY - a.y;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    onFlavor(FLAVORS[(FLAVORS.indexOf(flavor) + (dx < 0 ? 1 : 3)) % 4]!);
  };
  return (
    <section id="flavors" className={`stage${moved ? ' has-moved' : ''}`} aria-labelledby="stage-h" onTouchStart={start} onTouchEnd={end}>
      <div className="stage-ask">
        <h1 id="stage-h" style={{ '--len': headline.length } as CSSProperties}>{headline}</h1>
        {ordering && <StatusLine status={ordering} />}
        <MenuLink className="more">See the whole menu</MenuLink>
      </div>
      {FLAVORS.map((f) => (
        <Scene key={f} flavor={f} {...all[f]} state={f === flavor ? 'on' : f === leaving ? 'out' : 'off'} first={f === 'sour'} />
      ))}
    </section>
  );
}

function Scene({ flavor, word, thai, dish, line, image, state, first }: { flavor: Flavor; word: string; thai: string; dish: string; line: string; image: { path: string; alt: string } | null; state: 'on' | 'out' | 'off'; first: boolean }) {
  const { menu: m } = useReadable(menu);
  const { openItem } = useUi();
  const item: MenuItem | undefined = m?.categories.flatMap((x) => x.items).find((i) => sameName(i.name, dish));
  const own = item ? itemImage(item) : null;
  const n = [...word.replace(/\s/g, '')].length;
  const front = { wide: Math.max(0, n - FRONT[flavor].wide), tall: Math.max(0, n - FRONT[flavor].tall) };
  const from = item ? (item.price ?? Math.min(...item.variants.map((v) => v.price))) : null;
  const live = state === 'on';
  // The sideways places are drawn for these four pictures; any other dish stands in the middle, clear of the text.
  const fitted = (own ?? image?.path ?? '').includes(`/${FRONT[flavor].picture}.`);
  return (
    <div className={`scene is-${state}${fitted ? '' : ' is-other'}`} data-world={flavor} data-flavor={flavor} inert={!live} style={{ '--n': n } as CSSProperties}>
      <Word text={word} />
      <div className="stage-dish">
        <Cutout path={own ?? image?.path ?? null} alt={own && own !== image?.path ? '' : image?.alt} sizes={STAGE_SIZES} eager={first} size={1600} />
      </div>
      <Word text={word} front={front} className="is-front" />
      <div className="stage-card">
        <p className="stage-flavor"><span className="sr-only">{word}: </span>{thai && <span lang="th">{thai}</span>}</p>
        <h2 className="stage-name">{item?.name ?? dish}</h2>
        {line && <p className="stage-line">{line}</p>}
        <p className="stage-buy">
          {item && m && from !== null && (item.available
            ? (
              <button type="button" className="btn" onClick={() => openItem(item, flavor)}>
                <span>Add<span className="sr-only"> {item.name}, </span></span><span className="fig">{item.price === null && 'from '}{price(from, m.currency)}</span>
              </button>
            )
            : <span className="gone">Sold out today</span>)}
        </p>
      </div>
    </div>
  );
}
