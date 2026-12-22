// The order: the dishes themselves on the colour, the balance of the four flavors, pickup or
// delivery, when, and the engine's estimate. One panel, in the order window and on /cart.
import { useEffect, useMemo, useState } from 'react';
import type { FulfillmentMethod, Menu as MenuData, OrderingStatus, Quote, QuoteEstimate } from '@profitstudio/restaurant-engine';
import { messageFor } from '@profitstudio/restaurant-engine/storefront';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { client } from '../lib/engine';
import { categoryFlavor, dishFlavor, FLAVORS, type Flavor, type Leads } from '../lib/flavors';
import { dayLabel, money, price, timeIn } from '../lib/format';
import { navigate } from '../lib/router';
import { cart, menu } from '../lib/store';
import { Dish } from './Dish';
import { CloseButton, Stepper } from './icons';
import { Jar } from './Jar';
import { useFlavors } from './Stage';
import { StatusLine } from './StatusLine';
import { MenuLink, useUi } from './ui';

type Slots = OrderingStatus['methods']['pickup']['slots'];
const localDate = (iso: string, tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
const plusDays = (date: string, n: number) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** The engine lists one day's times per ordering status, so each day ahead (at most a week) is asked for on its own. */
function useDaysAhead(status: OrderingStatus | null): OrderingStatus[] {
  const [days, setDays] = useState<OrderingStatus[]>([]);
  useEffect(() => {
    const ahead = status?.accepting ? Math.min(status.scheduling.daysAhead, 7) : 0;
    if (!status || ahead <= 0) { setDays([]); return; }
    let alive = true;
    Promise.all(Array.from({ length: ahead }, (_, i) => client.getOrderingStatus(plusDays(status.date, i + 1)))).then(
      (rs) => { if (alive) setDays(rs.flatMap((r) => (r.ok ? [r.data] : []))); },
      () => { if (alive) setDays([]); },
    );
    return () => { alive = false; };
  }, [status]);
  return days;
}

/** A line's dish on the menu and the flavor it leads with. */
export function findDish(m: MenuData | null | undefined, leads: Leads, itemId: string) {
  for (const [n, cat] of (m?.categories ?? []).entries()) {
    const item = cat.items.find((i) => i.id === itemId);
    if (item) return { item, flavor: dishFlavor(leads, item, categoryFlavor(leads, cat, n)) };
  }
  return null;
}

/** Totals of an estimate (the order) or the engine's quote (checkout). */
export function Totals({ q, label = 'Total' }: { q: QuoteEstimate | Quote; label?: string }) {
  return (
    <dl className="totals" aria-label={label}>
      <div><dt>Subtotal</dt><dd>{money(q.subtotal, q.currency)}</dd></div>
      {q.method === 'delivery' && <div><dt>Delivery{q.zone ? ` to ${q.zone.name}` : ''}</dt><dd>{q.deliveryFee ? money(q.deliveryFee, q.currency) : 'Free'}</dd></div>}
      {q.tax.amount > 0 && <div><dt>{q.tax.label}{q.tax.included ? ' (included)' : ''}</dt><dd>{money(q.tax.amount, q.currency)}</dd></div>}
      <div className="grand"><dt>{label}</dt><dd>{money(q.total, q.currency)}</dd></div>
    </dl>
  );
}

export function CartPanel({ onClose }: { onClose?(): void }) {
  const c = useReadable(cart);
  const { menu: m, ordering } = useReadable(menu);
  const { leads } = useUi();
  const ahead = useDaysAhead(ordering ?? null);
  const estimate = useMemo(() => (m && ordering && c.lines.length ? cart.estimate(m, ordering) : null), [m, ordering, c]);
  const Title = onClose ? 'h2' : 'h1';
  const f = c.fulfillment;
  const head = <header className="order-head"><Title id="cart-title" tabIndex={-1}>Your order</Title>{onClose && <CloseButton onClick={onClose} />}</header>;
  if (!c.lines.length) {
    return (
      <div className="window-in">
        {head}
        <div className="order-empty">
          <div className="empty-jars" aria-hidden="true">{FLAVORS.map((x) => <Jar key={x} flavor={x} sizes="96px" />)}</div>
          <p>Nothing here yet. Start with whichever flavor you are hungry for.</p>
          <MenuLink className="btn" onClick={() => onClose?.()}>See the menu</MenuLink>
        </div>
      </div>
    );
  }
  if (!m || !ordering) return <div className="window-in">{head}<p className="order-empty" role="status">Loading…</p></div>;
  // Today's times and those of the days ahead, for the chosen method. When "as soon as possible"
  // is not on offer (closed now, or too late today), the order needs one of these times.
  const slots = [...ordering.methods[f.method].slots, ...ahead.flatMap((d) => d.methods[f.method].slots)];
  const needsTime = !ordering.methods[f.method].asap && !f.requestedAt;
  const needsArea = f.method === 'delivery' && !f.zoneId;
  // Paused or off: the status line already says so, so the engine's refusal is said once, quietly, under the button.
  const refused = !!estimate && !estimate.ok && !ordering.accepting && estimate.error.code === ordering.refusal;
  const dishes = c.lines.map((l) => findDish(m, leads, l.itemId));
  return (
    <div className="window-in">
      {head}
      <div className="order-scroll">
        <StatusLine status={ordering} />
        <ul className="order-lines">
          {c.lines.map((l, n) => (
            <li key={l.key}>
              <div className="line-pic">{dishes[n] && <Dish item={dishes[n].item} sizes="120px" />}</div>
              <div className="line-words">
                <h3>{l.display.name}</h3>
                {(l.display.variantName || l.display.options.length > 0) && <p>{[l.display.variantName, ...l.display.options].filter(Boolean).join(', ')}</p>}
                {l.instructions && <p>“{l.instructions}”</p>}
              </div>
              <p className="line-sum fig">{money(l.display.unitEstimate * l.quantity, m.currency)}</p>
              <Stepper value={l.quantity} label="" removes={l.display.name} onLess={() => (l.quantity === 1 ? cart.remove(l.key) : cart.setQuantity(l.key, l.quantity - 1))} onMore={() => cart.setQuantity(l.key, l.quantity + 1)} />
            </li>
          ))}
        </ul>
        <Balance have={dishes.flatMap((d) => (d ? [d.flavor] : []))} onGo={onClose} />
        <Fulfillment status={ordering} slots={slots} />
        {estimate && (estimate.ok
          ? <Totals q={estimate.data} label="Estimated total" />
          : !refused && <p className="problem" role="alert">{messageFor(estimate.error)}</p>)}
      </div>
      <div className="window-foot is-stacked">
        <button type="button" className="btn btn-wide checkout-btn" disabled={!estimate?.ok || needsArea || needsTime} onClick={() => { onClose?.(); navigate('/checkout'); }}>
          <span>Go to checkout</span>{estimate?.ok && <span className="fig">{money(estimate.data.total, estimate.data.currency)}</span>}
        </button>
        <p className="fine">{refused ? messageFor(estimate.error)
          : needsArea ? 'Choose your delivery area first.'
          : needsTime ? (slots.length ? 'Choose a time first.' : 'No times are available right now.')
          : 'The restaurant confirms the final price at checkout.'}</p>
      </div>
    </div>
  );
}

/** The /cart page: the same panel, at page width. */
export function CartPage() { return <div className="page page-narrow cart-page"><CartPanel /></div>; }

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/** Which of the four flavors the order has, and the way to the first one it lacks. */
function Balance({ have, onGo }: { have: Flavor[]; onGo?(): void }) {
  const words = useFlavors();
  const got = FLAVORS.filter((f) => have.includes(f));
  const missing = FLAVORS.find((f) => !have.includes(f));
  const say = list(got.map((f) => words[f].word.toLowerCase()));
  return (
    <div className="balance">
      <div className="balance-jars" aria-hidden="true">{FLAVORS.map((f) => <span key={f} className={have.includes(f) ? 'is-in' : undefined}><Jar flavor={f} sizes="56px" /></span>)}</div>
      <p>{missing ? <>So far this order is {say}.{' '}
        <a href={`/#${missing}`} onClick={(e) => { e.preventDefault(); onGo?.(); toFlavor(missing); }}>Add something {words[missing].word.toLowerCase()}</a></>
        : 'All four flavors. That is a table.'}</p>
    </div>
  );
}
function toFlavor(f: Flavor) {
  if (location.pathname !== '/') { navigate('/#menu'); return; }
  // From the order window: the page is below its first screen or on it; either way go to that part of the menu.
  requestAnimationFrame(() => window.dispatchEvent(new CustomEvent('flavor-part', { detail: f })));
}

function Radio({ name, checked, onChange, title, sub }: { name: string; checked: boolean; onChange(): void; title: string; sub?: string }) {
  return <label className="chip"><input type="radio" name={name} checked={checked} onChange={onChange} /><span>{title}</span>{sub && <> <span className="fig">{sub}</span></>}</label>;
}

function Fulfillment({ status, slots }: { status: OrderingStatus; slots: Slots }) {
  const { fulfillment: f } = useReadable(cart);
  const methods = (['pickup', 'delivery'] as FulfillmentMethod[]).filter((x) => status.methods[x].enabled);
  const ms = status.methods[f.method];
  const tz = status.timeZone;
  const days = useMemo(() => {
    const by = new Map<string, Slots>();
    for (const s of slots) { const d = localDate(s.at, tz); by.set(d, [...(by.get(d) ?? []), s]); }
    return by;
  }, [slots, tz]);
  const day = f.requestedAt ? localDate(f.requestedAt, tz) : [...days.keys()][0];
  const zone = ms.zones?.find((z) => z.id === f.zoneId) ?? null;
  const set = (patch: Partial<typeof f>) => cart.setFulfillment({ ...f, ...patch });
  return (
    <div className="how">
      <fieldset>
        <legend><span className="opt-name">Pickup or delivery</span></legend>
        <div className="chips">
          {methods.map((x) => (
            <Radio key={x} name="method" checked={f.method === x} onChange={() => cart.setFulfillment({ method: x, requestedAt: null, zoneId: null, postcode: null })}
              title={x === 'pickup' ? 'Pickup' : 'Delivery'} sub={`about ${status.methods[x].prepMinutes} min`} />
          ))}
        </div>
      </fieldset>
      {f.method === 'delivery' && ms.zones && (
        <div className="pair">
          <div className="field">
            <label htmlFor="zone">Delivery area</label>
            <select id="zone" value={f.zoneId ?? ''} onChange={(e) => set({ zoneId: e.target.value || null, postcode: null })} required>
              <option value="">Choose your area</option>
              {ms.zones.map((z) => <option key={z.id} value={z.id}>{z.name}: {z.fee ? price(z.fee, status.currency) : 'free'}{z.minimum ? `, minimum ${price(z.minimum, status.currency)}` : ''}</option>)}
            </select>
          </div>
          {zone?.postcodeRequired && (
            <div className="field"><label htmlFor="zip">ZIP code</label><input id="zip" inputMode="numeric" autoComplete="postal-code" value={f.postcode ?? ''} onChange={(e) => set({ postcode: e.target.value })} required /></div>
          )}
        </div>
      )}
      <fieldset>
        <legend><span className="opt-name">When</span></legend>
        {(ms.asap || slots.length > 0) && (
          <div className="chips">
            {ms.asap && <Radio name="when" checked={!f.requestedAt} onChange={() => set({ requestedAt: null })} title="As soon as possible" />}
            {slots.length > 0 && <Radio name="when" checked={!!f.requestedAt} onChange={() => set({ requestedAt: slots[0]!.at })} title="Schedule for later" />}
          </div>
        )}
        {!ms.asap && slots.length === 0 && (status.accepting
          ? <p className="problem">No times are available for {f.method} right now.</p>
          : <p className="fine">Times open again with online orders.</p>)}
        {f.requestedAt && (
          <div className="pair when-pick">
            <div className="field">
              <label htmlFor="day">Day</label>
              <select id="day" value={day} onChange={(e) => set({ requestedAt: days.get(e.target.value)?.[0]?.at ?? null })}>
                {[...days.keys()].map((d) => <option key={d} value={d}>{dayLabel(d, tz, status.date)}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="time">Time</label>
              <select id="time" value={f.requestedAt} onChange={(e) => set({ requestedAt: e.target.value })}>
                {(days.get(day ?? '') ?? []).map((s) => <option key={s.at} value={s.at} disabled={s.remaining === 0}>{timeIn(s.at, tz)}{s.remaining === 0 ? ' (full)' : ''}</option>)}
              </select>
            </div>
          </div>
        )}
      </fieldset>
    </div>
  );
}
