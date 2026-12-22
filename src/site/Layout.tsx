// The frame of every page: the ground in one flavor's colour, the counter at the foot of the
// screen (the four jars are the way around, the order stands at its right end), the item window,
// the order and the footer.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MODE_NOTICES, type MenuItem } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { demo, isSimulated } from '../lib/engine';
import { FLAVORS, leadsFrom, type Flavor } from '../lib/flavors';
import { phone, price } from '../lib/format';
import { isBundledPicture, itemImage } from '../lib/images';
import { Link, navigate, usePath } from '../lib/router';
import { cart, forgetMyOrders, menu } from '../lib/store';
import { CartPanel } from './Cart';
import { useGround } from './Ground';
import { ItemSheet } from './ItemSheet';
import { Jar } from './Jar';
import { useFlavors } from './Stage';
import { MenuLink, plainClick, UiContext, type Ui } from './ui';

/**
 * Demo and preview only: what this website is, in the engine's words, at the foot of every page.
 * Nothing sits over the website itself (docs/DEMO-PRESENTATION.md): the checkout says it again
 * above "Place order". Callers branch on the build-time constant, so production never contains it.
 */
function DemoNotice() {
  const n = MODE_NOTICES[__RESTAURANT_MODE__ === 'demo' ? 'demo' : 'preview'];
  return <p className="foot-demo"><strong>{n.title}.</strong> {n.body}</p>;
}

const PAGES = [{ to: '/four-flavors', label: 'The caddy' }, { to: '/visit', label: 'Visit' }, { to: '/track', label: 'Track' }];
/** Pages where the order is already the whole page: no counter. */
const ORDER_PAGES = ['/cart', '/checkout', '/order-placed'];
const SITE_IMAGES = ['sour.image', 'salty.image', 'hot.image', 'sweet.image', 'story.jars', 'visit.image'];

export function Layout({ children }: { children: ReactNode }) {
  const { itemCount, lines } = useReadable(cart);
  const { menu: m, ordering } = useReadable(menu);
  const path = usePath().replace(/\/+$/, '') || '/';
  const c = useContent();
  const flavors = useFlavors();
  const { world, setWorld, layer } = useGround();
  const leads = useMemo(() => leadsFrom(c.list('leads.list')), [c]);
  const usesBundled = useMemo(() => !isSimulated && (
    SITE_IMAGES.some((id) => isBundledPicture(c.image(id)?.path))
    || (m?.categories ?? []).some((cat) => cat.items.some((i) => isBundledPicture(itemImage(i))))
  ), [c, m]);
  const name = c.text('brand.name');
  const place = c.text('brand.place');
  // A display estimate from the engine's own line estimates; checkout shows the engine's quote.
  const estimate = useMemo(() => lines.reduce((n, l) => n + l.display.unitEstimate * l.quantity, 0), [lines]);
  const currency = m?.currency; // the engine's, once the menu has loaded

  const [orderOpen, setOrderOpen] = useState(false);
  const [open, setOpen] = useState<{ item: MenuItem; flavor: Flavor } | null>(null);
  const [toast, setToast] = useState<{ id: number; name?: string; text?: string } | null>(null);
  const timer = useRef(0);
  const say = useCallback((t: { name?: string; text?: string }) => {
    window.clearTimeout(timer.current);
    setToast({ id: Date.now(), ...t });
    timer.current = window.setTimeout(() => setToast(null), 4500);
  }, []);
  const openOrder = useCallback(() => {
    setToast(null);
    if (location.pathname === '/checkout') { navigate('/cart'); return; } // checkout re-quotes when it opens again
    setOrderOpen(true);
  }, []);
  const openItem = useCallback((item: MenuItem, flavor: Flavor) => setOpen({ item, flavor }), []);
  const ui = useMemo<Ui>(() => ({ world, setWorld, leads, openItem, openOrder }), [world, setWorld, leads, openItem, openOrder]);
  useEffect(() => { setOrderOpen(false); setOpen(null); }, [path]);

  // Demo and preview: the demo back to its fixture, in this browser only. Production folds it away.
  const resetDemo = __RESTAURANT_MODE__ !== 'production' ? () => {
    if (!demo || !confirm('Reset the demo? Orders and changes made in this browser are removed.')) return;
    demo.reset(); cart.clear(); forgetMyOrders(); void menu.load();
    navigate('/');
    document.getElementById('main')?.focus({ preventScroll: true });
    say({ text: 'The demo is reset.' });
  } : undefined;

  const counter = !ORDER_PAGES.includes(path);
  const items = `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;
  const a = ordering?.business.address;
  const links = c.list('footer.links').map((x) => x.link as { href: string; label?: string } | null).filter((l): l is { href: string; label?: string } => !!l);
  const brand = (
    <Link to="/" className="brand"><span className="brand-name">{name}</span>{place && <>{' '}<span className="brand-place">{place}</span></>}<span className="sr-only">, home</span></Link>
  );
  const pages = PAGES.map((n) => <Link key={n.to} to={n.to} aria-current={path === n.to ? 'page' : undefined}>{n.label}</Link>);

  return (
    <UiContext.Provider value={ui}>
      {layer}
      <div className={`site ${counter ? 'has-counter' : 'is-order'}`}>
        <a className="skip" href="#main">Skip to content</a>
        <header className="top">
          {brand}
          <nav aria-label="Pages" className="pages">{!counter && <MenuLink>Menu</MenuLink>}{pages}</nav>
        </header>

        {counter && (
          <div className="counter">
            <div className="counter-in">
              <div className="counter-brand">{brand}</div>
              <nav aria-label="Four flavors" className="jars">
                {FLAVORS.map((f) => (
                  <a key={f} href={`/#${f}`} data-jar={f} data-world={f} aria-current={path === '/' && world === f ? 'true' : undefined}
                    onClick={(e) => {
                      if (!plainClick(e)) return;
                      e.preventDefault();
                      if (path === '/') window.dispatchEvent(new CustomEvent('flavor', { detail: f }));
                      else navigate(`/#${f}`);
                    }}>
                    <Jar flavor={f} />
                    <span className="jar-name">{flavors[f].word}</span>
                  </a>
                ))}
              </nav>
              <nav aria-label="Pages" className="counter-pages">{pages}</nav>
              {itemCount > 0
                ? (
                  <button type="button" className="order-btn" onClick={openOrder} aria-haspopup="dialog">
                    <span>Order</span>{' '}<span className="order-count" key={itemCount} aria-hidden="true">{itemCount}</span><span className="sr-only">{items}</span>{' '}
                    {currency && <span className="fig order-total">{price(estimate, currency)}</span>}
                  </button>
                )
                : <MenuLink className="order-btn">Menu</MenuLink>}
            </div>
          </div>
        )}

        <main id="main" tabIndex={-1}>{children}</main>

        <footer className="foot">
          <div className="foot-in">
            <p className="foot-name">{name}</p>
            <div className="foot-cols">
              <div>
                {a && <address>{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{[a.locality, a.region].filter(Boolean).join(', ')} {a.postcode}</address>}
                <p className="foot-links">
                  {ordering?.business.phone && <a href={`tel:${ordering.business.phone}`}>{phone(ordering.business.phone)}</a>}
                  {links.map((l, i) => <a key={i} href={l.href} rel="noopener">{l.label || l.href.replace(/^(mailto|tel):/, '')}</a>)}
                </p>
              </div>
              <nav aria-label="Footer" className="foot-links"><MenuLink>Menu</MenuLink>{pages}</nav>
              <div className="foot-notes">
                {__RESTAURANT_MODE__ !== 'production' && <DemoNotice />}
                {c.text('footer.note') && <p>{c.text('footer.note')}</p>}
                {/* The bundled pictures are AI illustrations: the demo and preview always say so; a live site
                    only while it still shows one of them. */}
                {isSimulated
                  ? <p>The food and room images are AI illustrations made for this demo.</p>
                  : usesBundled && <p>Illustrative food pictures made with AI.</p>}
                <p className="foot-links">
                  <Link to="/admin">{__RESTAURANT_MODE__ === 'demo' ? 'Demo dashboard' : 'Restaurant dashboard'}</Link>
                  {__RESTAURANT_MODE__ !== 'production' && <button type="button" onClick={resetDemo}>{MODE_NOTICES.demo.reset}</button>}
                </p>
              </div>
            </div>
          </div>
        </footer>

        <OrderWindow open={orderOpen} world={world} onClose={() => setOrderOpen(false)} />
        {open && m && <ItemSheet item={open.item} flavor={open.flavor} menu={m} onClose={(added) => { setOpen(null); if (added) say({ name: added }); }} />}

        <div className="toast-at" role="status" aria-live="polite">
          {toast && (
            <div className="toast" key={toast.id}>
              {toast.name
                ? <><p><strong>{toast.name}</strong> is in your order.</p><button type="button" onClick={openOrder}>See order</button></>
                : <p>{toast.text}</p>}
            </div>
          )}
        </div>
      </div>
    </UiContext.Provider>
  );
}

function OrderWindow({ open, world, onClose }: { open: boolean; world: Flavor; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="window order-window" data-world={world} aria-labelledby="cart-title" onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      {open && <CartPanel onClose={() => ref.current?.close()} />}
    </dialog>
  );
}
