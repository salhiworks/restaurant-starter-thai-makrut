// Checkout: who, where, how you pay, on the sweet pink; the order's dishes beside it. The engine
// quotes the price and checks every field.
import { cloneElement, useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactElement } from 'react';
import { MODE_NOTICES, trackingPath, type PaymentMethodCode } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { money, timeIn } from '../lib/format';
import { Link, navigate } from '../lib/router';
import { cart, checkout, menu, rememberOrder } from '../lib/store';
import { findDish, Totals } from './Cart';
import { Dish } from './Dish';
import { StatusLine } from './StatusLine';
import { MenuLink, useUi, useWorld } from './ui';

const PAY: Record<PaymentMethodCode, string> = { cash: 'Cash', card_in_person: 'Card, in person' };
// Fictional details for the demo only (555-01xx numbers are reserved for fiction).
const SAMPLE = { name: 'Robin Castellanos', phone: '+1 503 555 0127', email: 'robin@example.com', line1: '1822 SE Taylor Court', line2: 'Apt 3', notes: 'Green gate, ring twice' };
const EMPTY = { name: '', phone: '', email: '', line1: '', line2: '', notes: '', note: '', pay: '' as PaymentMethodCode | '' };

export function Checkout() {
  useWorld('sweet');
  const st = useReadable(checkout);
  const c = useReadable(cart);
  const { ordering } = useReadable(menu);
  const [form, setForm] = useState(EMPTY);
  const trap = useRef<HTMLInputElement>(null);
  const errRef = useRef<HTMLDivElement>(null);
  const acted = useRef(false);
  const done = (code: string, token: string) => { rememberOrder(code, token); navigate(trackingPath(token, '/order-placed')); };
  useEffect(() => {
    checkout.reset();
    void checkout.recover().then((r) => { if (r) done(r.code, r.trackingToken); else void checkout.refreshQuote(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (st.error && acted.current) errRef.current?.focus(); }, [st.error]);

  if (!c.lines.length && st.phase !== 'placing') {
    return <div className="page page-narrow"><h1 className="title">Checkout</h1><p className="lede">Your order is empty.</p><p><MenuLink className="btn">See the menu</MenuLink></p></div>;
  }
  const q = st.quote;
  const method = q?.method ?? c.fulfillment.method;
  const pays = (ordering?.paymentMethods ?? []).filter((p) => p[method]);
  const pay = (form.pay || pays[0]?.code) ?? null;
  const tz = ordering?.timeZone ?? 'UTC';
  const bind = (k: keyof typeof form) => ({ value: form[k], onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value })) });
  const bad = (path: string) => st.fields[path];
  // Paused or off: the status line under the title says so; under the button it is said quietly.
  const refused = !!st.error && !!ordering && !ordering.accepting && st.error.error.code === ordering.refusal;
  const when = q ? (q.asap ? `ready around ${timeIn(q.estimatedReadyAt, tz)}` : `for ${timeIn(q.requestedAt ?? q.estimatedReadyAt, tz, true)}`) : null;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    acted.current = true;
    const r = await checkout.submit({
      customer: { name: form.name, phone: form.phone, email: form.email || null },
      deliveryAddress: method === 'delivery' ? { line1: form.line1, line2: form.line2 || null, notes: form.notes || null } : null,
      note: form.note,
      paymentMethod: pay,
    }, trap.current?.value);
    if (r) done(r.code, r.trackingToken);
  };
  return (
    <div className="page checkout">
      <header className="checkout-head">
        <h1 className="title">Checkout</h1>
        {q && when && <p className="lede">{q.method === 'pickup' ? 'Pickup at the counter' : `Delivery${q.zone ? ` to ${q.zone.name}` : ''}`}, {when}.</p>}
        {ordering && !ordering.accepting && <StatusLine status={ordering} />}
      </header>
      <Bill />
      <form className="checkout-form" onSubmit={submit} noValidate aria-describedby={st.error ? 'co-err' : undefined}>
        {__RESTAURANT_MODE__ !== 'production' && <p><button type="button" className="btn btn-line" onClick={() => setForm((f) => ({ ...f, ...SAMPLE }))}>Fill in sample details</button></p>}
        <fieldset>
          <legend className="part">Your details</legend>
          <Field label="Name" error={bad('customer.name')}><input {...bind('name')} autoComplete="name" required maxLength={80} /></Field>
          <div className="pair">
            <Field label="Phone" hint="Only about this order." error={bad('customer.phone')}><input {...bind('phone')} autoComplete="tel" inputMode="tel" required /></Field>
            <Field label="Email" optional={!ordering?.customer.emailRequired} error={bad('customer.email')}><input {...bind('email')} autoComplete="email" type="email" required={ordering?.customer.emailRequired} /></Field>
          </div>
        </fieldset>
        {method === 'delivery' && (
          <fieldset>
            <legend className="part">Delivery address</legend>
            <Field label="Street address" error={bad('deliveryAddress.line1')}><input {...bind('line1')} autoComplete="address-line1" required /></Field>
            <div className="pair">
              <Field label="Apartment, suite" optional error={bad('deliveryAddress.line2')}><input {...bind('line2')} autoComplete="address-line2" /></Field>
              <Field label="Directions for the driver" optional error={bad('deliveryAddress.notes')}><input {...bind('notes')} /></Field>
            </div>
          </fieldset>
        )}
        <fieldset>
          <legend className="part">Payment</legend>
          <p className="fine">You pay when you {method === 'pickup' ? 'pick up' : 'receive'} your order. Nothing is charged online.</p>
          <div className="chips">
            {pays.map((p) => <label key={p.code} className="chip"><input type="radio" name="pay" checked={pay === p.code} onChange={() => setForm((f) => ({ ...f, pay: p.code }))} /><span>{PAY[p.code]}</span></label>)}
          </div>
          {bad('paymentMethod') && <p className="problem">{bad('paymentMethod')}</p>}
        </fieldset>
        <Field label="Note for the kitchen" optional error={bad('note')}><textarea {...bind('note')} rows={2} maxLength={500} /></Field>
        {checkout.honeypot && <div className="hp" aria-hidden="true"><label>Leave this empty<input ref={trap} type="text" {...checkout.honeypot} defaultValue="" /></label></div>}
        <div ref={errRef} tabIndex={-1} id="co-err" role={st.error ? 'alert' : undefined}>
          {st.error && <p className={refused ? 'fine' : 'problem'}>{st.priceChanged ? 'The price changed since you opened checkout. Check the new total, then place the order again.' : st.error.message}</p>}
        </div>
        <div className="checkout-place">
          {/* Demo and preview: what placing this order does, said where it is placed (docs/DEMO-PRESENTATION.md). */}
          {__RESTAURANT_MODE__ !== 'production' && (
            <p className="demo-says" id="co-demo" role="note">
              {__RESTAURANT_MODE__ === 'demo'
                ? <span><strong>Demo order.</strong> No restaurant receives it and nothing is charged; it stays in this browser.</span>
                : <span><strong>{MODE_NOTICES.preview.title}.</strong> {MODE_NOTICES.preview.body}</span>}
            </p>
          )}
          <button type="submit" className="btn btn-wide place" aria-describedby={__RESTAURANT_MODE__ !== 'production' ? 'co-demo' : undefined} disabled={st.phase === 'placing' || st.phase === 'quoting' || !q}>
            <span>{st.phase === 'placing' ? 'Placing your order…' : 'Place order'}</span>{q && st.phase !== 'placing' && <span className="fig">{money(q.total, q.currency)}</span>}
          </button>
        </div>
      </form>
    </div>
  );
}

/** The order beside the form; on a narrow screen one line above it that opens. */
function Bill() {
  const st = useReadable(checkout);
  const c = useReadable(cart);
  const { menu: m, ordering } = useReadable(menu);
  const { leads } = useUi();
  const narrow = useNarrow();
  const [open, setOpen] = useState(false);
  const q = st.quote;
  const dishes = c.lines.map((l) => findDish(m, leads, l.itemId)?.item ?? null);
  const lines = q
    ? q.lines.map((l) => ({ n: l.quantity, name: l.name, more: [l.variantName, ...l.options.map((o) => o.name)], sum: money(l.lineTotal, q.currency) }))
    : c.lines.map((l) => ({ n: l.quantity, name: l.display.name, more: [l.display.variantName, ...l.display.options], sum: ordering ? money(l.display.unitEstimate * l.quantity, ordering.currency) : '' }));
  return (
    <aside className="bill" aria-labelledby="bill-h">
      <div className="bill-dishes" aria-hidden="true">{dishes.filter((d) => d !== null).slice(0, 3).map((d, i) => <Dish key={i} item={d} sizes="(min-width: 980px) 300px, 120px" />)}</div>
      <h2 id="bill-h" className="part">
        {narrow ? (
          <button type="button" className="bill-toggle" aria-expanded={open} aria-controls="bill-body" onClick={() => setOpen((v) => !v)}>
            <span>Your order, {c.itemCount} {c.itemCount === 1 ? 'item' : 'items'}</span>{q && <span className="fig">{money(q.total, q.currency)}</span>}
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5" /></svg>
          </button>
        ) : 'Your order'}
      </h2>
      <div id="bill-body" hidden={narrow && !open}>
        {st.phase === 'quoting' && !q && <p role="status" className="fine">Checking prices…</p>}
        <ul className="bill-lines">
          {lines.map((l, i) => <li key={i}><span><strong>{l.n} × {l.name}</strong>{l.more.filter(Boolean).length > 0 && <small>{l.more.filter(Boolean).join(', ')}</small>}</span><span className="fig">{l.sum}</span></li>)}
        </ul>
        {q && <Totals q={q} />}
        <Link to="/cart" className="more">Change your order</Link>
      </div>
    </aside>
  );
}

const NARROW = '(max-width: 979px)';
const watch = (on: () => void) => { const q = matchMedia(NARROW); q.addEventListener('change', on); return () => q.removeEventListener('change', on); };
const useNarrow = () => useSyncExternalStore(watch, () => matchMedia(NARROW).matches, () => false);

function Field({ label, hint, optional, error, children }: { label: string; hint?: string; optional?: boolean; error?: string; children: ReactElement<Record<string, unknown>> }) {
  const id = useId();
  const by = [hint && `${id}h`, error && `${id}e`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}{optional && <span className="opt-rule"> optional</span>}</label>
      {cloneElement(children, { id, 'aria-describedby': by, 'aria-invalid': error ? true : undefined })}
      {hint && <p id={`${id}h`} className="fine">{hint}</p>}
      {error && <p id={`${id}e`} className="problem">{error}</p>}
    </div>
  );
}
