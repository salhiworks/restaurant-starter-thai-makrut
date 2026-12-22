// The home page is the order page: the four flavors, then the whole menu. The page has one colour
// at a time, the flavor of the part of the menu you are reading. Every name, price, option,
// allergen and "sold out" comes from the engine.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Menu as MenuData, MenuCategory, MenuItem } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { categoryFlavor, dishFlavor, isFlavor, type Flavor } from '../lib/flavors';
import { price } from '../lib/format';
import { itemImage, picture } from '../lib/images';
import { Link } from '../lib/router';
import { menu } from '../lib/store';
import { Dish } from './Dish';
import { Stage, useFlavors } from './Stage';
import { goTo, useUi } from './ui';

export function Home() {
  const { menu: m, ordering, status, error } = useReadable(menu);
  const c = useContent();
  const { leads, setWorld } = useUi();
  const [flavor, setFlavor] = useState<Flavor>(() => { const h = location.hash.slice(1); return isFlavor(h) ? h : 'sour'; });
  const ready = !!(m && ordering);
  const cats = useMemo(() => (m?.categories ?? []).map((cat, i) => ({ cat, flavor: categoryFlavor(leads, cat, i) })), [m, leads]);

  // Which part of the page is being read decides its colour. While a jar is taking the reader to
  // its part, the parts in between do not flash past.
  const hold = useRef(0);
  const state = useRef({ flavor, cats });
  state.current = { flavor, cats };
  const read = useCallback(() => {
    if (Date.now() < hold.current) return;
    const line = window.innerHeight * 0.55;
    let f = state.current.flavor;
    for (const x of state.current.cats) {
      const el = document.getElementById(`cat-${x.cat.id}`);
      if (el && el.getBoundingClientRect().top <= line) f = x.flavor;
    }
    setWorld(f);
  }, [setWorld]);
  useEffect(() => {
    let frame = 0;
    const on = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; read(); }); };
    const free = () => { hold.current = 0; on(); };
    read();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('scrollend', free);
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('scrollend', free); window.removeEventListener('resize', on); cancelAnimationFrame(frame); };
  }, [read, flavor, cats]);

  // A jar: over the first screen it changes the flavor; further down it goes to that flavor's part of the menu.
  useEffect(() => {
    const on = (e: Event) => {
      const f = (e as CustomEvent<Flavor>).detail;
      const toPart = e.type === 'flavor-part'; // from the order: straight to the menu
      const stage = document.getElementById('flavors')?.getBoundingClientRect();
      const part = state.current.cats.find((x) => x.flavor === f);
      if (part && (toPart || (stage && stage.bottom < window.innerHeight * 0.45))) {
        hold.current = Date.now() + 1500;
        setWorld(f);
        goTo(`cat-${part.cat.id}`, `h-${part.cat.id}`);
      } else {
        setFlavor(f);
        if (stage && stage.top < -40) goTo('flavors');
      }
    };
    window.addEventListener('flavor', on);
    window.addEventListener('flavor-part', on);
    return () => { window.removeEventListener('flavor', on); window.removeEventListener('flavor-part', on); };
  }, [setWorld]);

  // Arriving from another page's "Menu" link (/#menu): scroll once the menu is there.
  useEffect(() => { if (ready && location.hash === '#menu') requestAnimationFrame(() => goTo('menu', 'menu-h')); }, [ready]);

  return (
    <>
      <Stage flavor={flavor} onFlavor={setFlavor} />
      <section id="menu" className="menu" aria-labelledby="menu-h">
        <header className="menu-top">
          <h2 id="menu-h" tabIndex={-1}>The menu</h2>
          {c.on('notice.show') && c.text('notice.text') && <p className="notice">{c.text('notice.text')}</p>}
        </header>
        {status === 'loading' && !m && <p role="status" className="menu-state">Loading the menu…</p>}
        {!ready && status !== 'loading' && (
          <div role="alert" className="menu-state">
            <p className="problem">The menu could not be loaded{error ? ` (${error.code})` : ''}.</p>
            <button type="button" className="btn" onClick={() => void menu.load()}>Try again</button>
          </div>
        )}
        {ready && cats.map((x, n) => <Category key={x.cat.id} cat={x.cat} flavor={x.flavor} menu={m} turn={n} />)}
      </section>
      <Room />
    </>
  );
}

const DAYS = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function served(c: MenuCategory): string | null {
  if (!c.windows.length) return null;
  const days = [...new Set(c.windows.map((w) => w.weekday))];
  return `Served ${days.length === 7 ? 'daily' : days.map((d) => DAYS[d]).join(', ')}`;
}

/**
 * Dishes with a picture stand on the colour in an uneven rhythm, big and small; the rest are a plain
 * list. The rhythm is chosen by how many there are, so any menu fills its rows.
 */
const THIRDS = ['f', 'g', 'h'];
const RHYTHM: Record<number, string[]> = { 1: ['a'], 2: ['b', 'c'], 3: ['a', 'd', 'e'], 4: ['b', 'c', 'd', 'e'], 5: ['b', 'c', 'f', 'g', 'h'], 6: ['b', 'c', 'f', 'g', 'h', 'a'] };
function rhythm(n: number, turn: number): string[] {
  if (n === 3 && turn % 2 === 0) return THIRDS; // every other part of three stands in a row
  const out: string[] = [];
  while (n > 6) { out.push(...RHYTHM[4]!); n -= 4; }
  return [...out, ...(RHYTHM[n] ?? [])];
}

function Category({ cat, flavor, menu: m, turn }: { cat: MenuCategory; flavor: Flavor; menu: MenuData; turn: number }) {
  const shown = cat.items.filter((i) => itemImage(i));
  const plain = cat.items.filter((i) => !itemImage(i));
  const steps = rhythm(shown.length, turn);
  return (
    <section id={`cat-${cat.id}`} className="cat" data-flavor={flavor} aria-labelledby={`h-${cat.id}`}>
      <header className="cat-head">
        <h3 id={`h-${cat.id}`} tabIndex={-1}>{cat.name}</h3>
        {cat.description && <p>{cat.description}</p>}
        {served(cat) && <p>{served(cat)}</p>}
      </header>
      {shown.length > 0 && <ul className="plates">{shown.map((i, n) => <Plate key={i.id} item={i} menu={m} step={steps[n] ?? 'd'} part={flavor} />)}</ul>}
      {plain.length > 0 && <ul className="listed">{plain.map((i) => <Listed key={i.id} item={i} menu={m} part={flavor} />)}</ul>}
    </section>
  );
}

function Price({ item, menu: m }: { item: MenuItem; menu: MenuData }) {
  if (item.price !== null) return <span className="fig">{price(item.price, m.currency)}</span>;
  return (
    <span className="sizes">
      {item.variants.map((v) => (
        <span key={v.id} className={v.available ? undefined : 'is-gone'}>{v.name} <span className="fig">{price(v.price, m.currency)}</span>{!v.available && ' (sold out)'}</span>
      ))}
    </span>
  );
}
const tagsOf = (item: MenuItem) => item.dietaryTags.filter((t) => ['vegan', 'vegetarian', 'gluten_free'].includes(t.code)).map((t) => t.label).join(', ');

/** The dish's own flavor, when it is not the one this part of the menu is in. */
function Lead({ item, part }: { item: MenuItem; part: Flavor }) {
  const { leads } = useUi();
  const words = useFlavors();
  const own = dishFlavor(leads, item, part);
  return own === part ? null : <span className="lead" data-world={own}>{words[own].word}</span>;
}

function Pick({ item, part }: { item: MenuItem; part: Flavor }) {
  const { leads, openItem } = useUi();
  return (
    <button type="button" className="pick" disabled={!item.available} onClick={() => openItem(item, dishFlavor(leads, item, part))}>
      {item.name}<span className="sr-only">{item.available ? ', choose and add to your order' : ', sold out'}</span>
    </button>
  );
}

function Plate({ item, menu: m, step, part }: { item: MenuItem; menu: MenuData; step: string; part: Flavor }) {
  const big = step === 'a' || step === 'b';
  return (
    <li className={`plate at-${step}${item.available ? '' : ' is-out'}`}>
      <div className="plate-pic">
        <Dish item={item} sizes={big ? '(min-width: 768px) 56vw, 94vw' : '(min-width: 768px) 36vw, 50vw'} />
        {item.available && <span className="plus" aria-hidden="true" />}
      </div>
      <div className="plate-words">
        <h4><Pick item={item} part={part} /></h4>
        <p className="plate-price">{item.available ? <Price item={item} menu={m} /> : <span className="gone">Sold out today</span>}<Lead item={item} part={part} /></p>
        {item.description && <p className="plate-desc">{item.description}</p>}
        {tagsOf(item) && <p className="tags">{tagsOf(item)}</p>}
      </div>
    </li>
  );
}

function Listed({ item, menu: m, part }: { item: MenuItem; menu: MenuData; part: Flavor }) {
  return (
    <li className={item.available ? undefined : 'is-out'}>
      <h4><Pick item={item} part={part} /></h4>
      <p className="plate-price">{item.available ? <Price item={item} menu={m} /> : <span className="gone">Sold out today</span>}<Lead item={item} part={part} /></p>
      <p className="plate-desc">{[item.description, tagsOf(item)].filter(Boolean).join(' ')}</p>
      {item.available && <span className="plus" aria-hidden="true" />}
    </li>
  );
}

function Room() {
  const c = useContent();
  const { ordering: s } = useReadable(menu);
  const room = c.image('visit.image');
  const pic = picture(room);
  const a = s?.business.address;
  return (
    <section className="room" aria-labelledby="room-h">
      <h2 id="room-h">{c.text('visit.title')}</h2>
      {room && pic && (
        <picture>
          {pic.avifSrcSet && <source type="image/avif" srcSet={pic.avifSrcSet} sizes="100vw" />}
          <img src={pic.src} srcSet={pic.srcSet} sizes="100vw" alt={room.alt} width={room.w} height={room.h} loading="lazy" decoding="async" />
        </picture>
      )}
      <div className="room-words">
        {a && <address>{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{[a.locality, a.region].filter(Boolean).join(', ')} {a.postcode}</address>}
        <Link to="/visit" className="more">Hours and delivery areas</Link>
      </div>
    </section>
  );
}
