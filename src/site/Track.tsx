// After the order: four jars land on a beam, one per step, and it comes level when the food is
// ready. The page takes each step's colour. The engine decides every status.
import { useEffect, useState } from 'react';
import { readTrackingToken, trackingPath, type OrderStatus, type TrackedOrder } from '@profitstudio/restaurant-engine';
import { useReadable, useTracking } from '@profitstudio/restaurant-engine/react';
import { client, demo, isSimulated } from '../lib/engine';
import { FLAVORS, type Flavor } from '../lib/flavors';
import { money, phone, timeIn } from '../lib/format';
import { Link } from '../lib/router';
import { menu, myOrders } from '../lib/store';
import { Cutout } from './Dish';
import { Jar } from './Jar';
import { useWorld } from './ui';

const SAY: Record<OrderStatus, string> = {
  received: 'Order received', accepted: 'Accepted', preparing: 'In the wok', ready: 'Ready', out_for_delivery: 'On its way', completed: 'Enjoy it',
  rejected: 'Not accepted', cancelled: 'Cancelled', expired: 'Not accepted', no_show: 'Not picked up',
};
const STATUS: Record<OrderStatus, string> = {
  received: 'Waiting for the restaurant to accept', accepted: 'Accepted', preparing: 'Being prepared', ready: 'Ready', out_for_delivery: 'Out for delivery', completed: 'Completed',
  rejected: 'Not accepted', cancelled: 'Cancelled', expired: 'Not accepted in time', no_show: 'Not picked up',
};
const REASON: Record<string, string> = {
  sold_out: 'Something you ordered sold out.', closing: 'The kitchen is closing.', too_busy: 'The kitchen is too busy right now.',
  outside_area: 'The address is outside the delivery area.', customer_request: 'Cancelled at your request.', test: 'This was a test order.', other: '',
};
const BAD: OrderStatus[] = ['rejected', 'cancelled', 'expired', 'no_show'];
const STEPS: Record<'pickup' | 'delivery', OrderStatus[]> = {
  pickup: ['received', 'accepted', 'preparing', 'ready', 'completed'],
  delivery: ['received', 'accepted', 'preparing', 'out_for_delivery', 'completed'],
};
const stepOf = (o: TrackedOrder) => (BAD.includes(o.status) ? -1 : STEPS[o.method].indexOf(o.status));
const colour = (o: TrackedOrder | null | undefined): Flavor => (o ? (BAD.includes(o.status) ? 'hot' : FLAVORS[Math.min(Math.max(stepOf(o), 0), 3)]!) : 'sour');

const deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
/** Times read as the restaurant's clock, as they did at checkout; the device's until the restaurant is known. */
function useTz() { const { ordering, menu: m } = useReadable(menu); return ordering?.timeZone ?? m?.timeZone ?? deviceTz; }
function useToken() {
  const [token, set] = useState(() => readTrackingToken(location.hash));
  useEffect(() => { const on = () => set(readTrackingToken(location.hash)); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  return token;
}
/** Follows the order; in a demo, refreshes as soon as the dashboard (this tab or another) changes it. */
function useOrder(token: string | null) {
  const t = useTracking(client, token, { pollMs: isSimulated ? 4000 : 15000 });
  useEffect(() => demo?.subscribe(() => void t.tracker?.refresh()), [t.tracker]);
  return t;
}

export const OrderPlaced = () => <Following placed />;
export const Track = () => <Following />;

function Following({ placed = false }: { placed?: boolean }) {
  const token = useToken();
  const t = useOrder(token);
  const tz = useTz();
  const o = t.order;
  useWorld(colour(o));
  if (!token) return <NoToken />;
  const bad = !!o && BAD.includes(o.status);
  const open = !!o && !bad && o.status !== 'completed';
  return (
    <div className="page track">
      {o ? (
        <>
          <div className="track-stage">
            <h1 className="track-word">{placed && o.status === 'received' ? 'Order placed' : SAY[o.status]}</h1>
            <Beam step={stepOf(o)} />
          </div>
          <div className="track-side">
            <p className="track-now" role="status" aria-live="polite">
              <strong>{STATUS[o.status]}</strong>{bad && o.reason && REASON[o.reason] ? `. ${REASON[o.reason]}` : '.'}
              {open && <> {!o.asap ? 'Scheduled for' : o.method === 'pickup' ? 'Ready around' : 'With you around'} <span className="fig">{timeIn(o.estimatedReadyAt, tz, !o.asap)}</span>.</>}
              {placed && o.status === 'received' && o.acceptanceDeadline && <> {o.business.name} confirms by <span className="fig">{timeIn(o.acceptanceDeadline, tz)}</span>.</>}
            </p>
            <p className="track-code">Order <strong className="fig">{o.code}</strong></p>
            {!bad && <Steps o={o} tz={tz} />}
            {placed && (
              <>
                <p className="fine">Keep this page’s link to follow your order. Anyone with the link can see it.</p>
                <p className="row">
                  <Link to={trackingPath(token, '/track')} className="btn">Track this order</Link>
                  {__RESTAURANT_MODE__ === 'demo' && <Link to="/admin#/orders" className="btn btn-line">View demo dashboard</Link>}
                </p>
              </>
            )}
            {__RESTAURANT_MODE__ !== 'production' && <p className="demo-says" role="note">Demo order: no restaurant receives this.{placed && ' It lives in this browser only.'}</p>}
            {__RESTAURANT_MODE__ === 'demo' && !placed && open && <p><Link to="/admin#/orders" className="more">Move this order along in the demo dashboard</Link></p>}
            {t.error && <p className="fine" role="status">Could not refresh just now; showing the last update.</p>}
            <Details o={o} />
          </div>
        </>
      ) : (
        <div className="page-narrow">
          <h1 className="title">{placed ? 'Order placed' : 'Your order'}</h1>
          {t.status === 'loading' && <p role="status" className="lede">Loading your order…</p>}
          {t.status === 'not_found' && <p role="alert" className="problem">We could not find this order. Check that you opened the whole link from your confirmation.</p>}
        </div>
      )}
    </div>
  );
}

/** The beam on a makrut lime. Each step sets down one jar; the fourth makes it level. */
const TILT = [-9, 5, -4, 0, 0];
function Beam({ step }: { step: number }) {
  // Set down so that the sides take turns: outer left, outer right, inner left, inner right.
  const place: Flavor[] = ['sour', 'hot', 'sweet', 'salty'];
  const order: Record<Flavor, number> = { sour: 0, salty: 1, hot: 2, sweet: 3 };
  return (
    <div className={`beam${step < 0 ? ' is-off' : ''}`} aria-hidden="true" style={{ ['--tilt' as string]: `${step < 0 ? 12 : TILT[step] ?? 0}deg` }}>
      <div className="beam-arm">
        {place.map((f) => <span key={f} className={`beam-jar${order[f] <= step ? ' is-on' : ''}`}><Jar flavor={f} sizes="(min-width: 768px) 130px, 76px" /></span>)}
        <span className="beam-bar" />
      </div>
      <Cutout path="photos/makrut-lime.png" sizes="(min-width: 768px) 240px, 40vw" className="beam-lime" size={960} />
    </div>
  );
}

function Steps({ o, tz }: { o: TrackedOrder; tz: string }) {
  const at = new Map(o.timeline.map((e) => [e.status, e.at]));
  return (
    <ol className="steps">
      {STEPS[o.method].map((s) => (
        <li key={s} className={s === o.status ? 'current' : at.has(s) ? 'done' : undefined} aria-current={s === o.status ? 'step' : undefined}>
          <span>{s === 'received' ? 'Received' : STATUS[s]}</span>{at.get(s) && <span className="fig">{timeIn(at.get(s)!, tz)}</span>}
        </li>
      ))}
    </ol>
  );
}

function Details({ o }: { o: TrackedOrder }) {
  return (
    <section aria-labelledby="od" className="track-details">
      <h2 id="od" className="part">What you ordered</h2>
      <ul className="bill-lines">
        {o.lines.map((l, i) => <li key={i}><span><strong>{l.quantity} × {l.name}</strong>{(l.variantName || l.options.length > 0) && <small>{[l.variantName, ...l.options.map((x) => x.name)].filter(Boolean).join(', ')}</small>}</span><span className="fig">{money(l.lineTotal, o.currency)}</span></li>)}
      </ul>
      <dl className="totals"><div className="grand"><dt>Total</dt><dd>{money(o.total, o.currency)}</dd></div></dl>
      <p className="fine">{o.method === 'pickup' ? 'Pickup' : `Delivery${o.deliveryArea ? ` to ${o.deliveryArea}` : ''}`}, pay {o.payment.method === 'cash' ? 'cash' : 'by card'} in person.{o.business.phone && <> Questions? Call <a href={`tel:${o.business.phone}`}>{phone(o.business.phone)}</a>.</>}</p>
    </section>
  );
}

function NoToken() {
  const mine = myOrders();
  return (
    <div className="page track">
      <div className="track-stage"><h1 className="track-word">Track order</h1><Beam step={3} /></div>
      <div className="track-side">
        <p className="track-now">Open the link from your order confirmation to follow it here. Each step sets a jar on the beam; when it is level, your food is ready.</p>
        {mine.length > 0 && (
          <section aria-labelledby="mine" className="track-details">
            <h2 id="mine" className="part">Orders from this browser</h2>
            <ul className="mine">{mine.map((o) => <li key={o.code}><Link to={trackingPath(o.token, '/track')} className="more">Order <span className="fig">{o.code}</span></Link></li>)}</ul>
          </section>
        )}
      </div>
    </div>
  );
}
