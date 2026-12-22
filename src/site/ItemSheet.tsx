// One dish: a full-height window in the dish's own colour, the dish standing in its flavor's word,
// the choices straight on the colour. The spice level is a row of drawn chilies. The engine's
// selection controller checks every rule; this only shows them.
import { useEffect, useRef, useState } from 'react';
import type { Menu as MenuData, MenuItem } from '@profitstudio/restaurant-engine';
import { useItemSelection } from '@profitstudio/restaurant-engine/react';
import { site } from '../content/site';
import { sameName, type Flavor } from '../lib/flavors';
import { money, price } from '../lib/format';
import { itemImage } from '../lib/images';
import { cart } from '../lib/store';
import { Dish } from './Dish';
import { Chili, CloseButton, Stepper } from './icons';
import { useFlavors } from './Stage';
import { calm } from './ui';
import { Word } from './Word';

type Group = ReturnType<typeof useItemSelection>['groups'][number];

export function ItemSheet({ item, flavor, menu: m, onClose }: { item: MenuItem; flavor: Flavor; menu: MenuData; onClose(added: string | null): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const sel = useItemSelection(item);
  const words = useFlavors()[flavor];
  const [tries, setTries] = useState(0);
  const added = useRef(false);
  useEffect(() => { ref.current?.showModal(); }, []);
  // After a refused "Add", the first problem comes into view and takes focus.
  useEffect(() => {
    if (!tries) return;
    const el = ref.current?.querySelector<HTMLElement>('.problem');
    el?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    el?.focus({ preventScroll: true });
  }, [tries]);
  const add = () => {
    const line = sel.selection.confirm();
    if (!line) { setTries((n) => n + 1); return; }
    cart.add(line);
    added.current = true;
    ref.current?.close();
  };
  // The engine refuses a sized item without a size; say so beside the sizes.
  const sizeMissing = tries > 0 && item.variants.length > 0 && !sel.variantId && !!sel.problem;
  const total = sel.unitEstimate !== null ? sel.unitEstimate * sel.quantity : null;
  const last = [...words.word.replace(/\s/g, '')].length - 1; // the letter that passes in front of the dish
  const pictured = !!itemImage(item);
  return (
    <dialog ref={ref} className={`window item-window${pictured ? '' : ' is-plain'}`} data-world={flavor} aria-labelledby="item-h"
      onClose={() => onClose(added.current ? item.name : null)}
      onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <form method="dialog" className="window-in" onSubmit={(e) => { e.preventDefault(); add(); }} noValidate>
        <CloseButton onClick={() => ref.current?.close()} />
        <div className="item-scroll">
          {pictured && (
            <div className="item-stage" aria-hidden="true">
              <Word text={words.word} />
              <Dish item={item} sizes="(min-width: 900px) 640px, 90vw" />
              <Word text={words.word} className="is-front" front={{ wide: last, tall: last }} />
            </div>
          )}
          <div className="item-choices">
            <header>
              <h2 id="item-h">{item.name}</h2>
              {item.description && <p className="item-desc">{item.description}</p>}
              <p className="item-facts">
                {item.dietaryTags.length > 0 && <span>{item.dietaryTags.map((t) => t.label).join(', ')}. </span>}
                {item.allergenInfo === 'provided'
                  ? (item.allergens.length > 0
                    ? <span><strong>Allergens:</strong> {item.allergens.map((a) => `${a.label}${a.level === 'may_contain' ? ' (may contain)' : ''}`).join(', ')}.</span>
                    : <span>No listed allergens.</span>)
                  : <span>Allergen information not provided. Ask us before you order.</span>}
              </p>
            </header>

            {item.variants.length > 0 && (
              <fieldset aria-invalid={sizeMissing ? true : undefined} aria-describedby={sizeMissing ? 'size-problem' : undefined}>
                <legend><span className="opt-name">Size</span> <span className="opt-rule">Choose one</span></legend>
                <div className="chips">
                  {item.variants.map((v) => (
                    <label key={v.id} className="chip">
                      <input type="radio" name="variant" checked={sel.variantId === v.id} disabled={!v.available} onChange={() => sel.selection.chooseVariant(v.id)} />
                      <span>{v.name}</span> <span className="fig">{v.available ? price(v.price, m.currency) : 'sold out'}</span>
                    </label>
                  ))}
                </div>
                {sizeMissing && <p id="size-problem" className="problem" role="alert" tabIndex={-1}>{sel.problem}</p>}
              </fieldset>
            )}

            {sel.groups.map((g) => (
              <fieldset key={g.group.id} aria-describedby={g.problem ? g.ids.problem : undefined} aria-invalid={g.problem ? true : undefined}>
                <legend id={g.ids.legend}><span className="opt-name">{g.group.name}</span> <span id={g.ids.rule} className="opt-rule">{g.rule}</span></legend>
                {isSpice(g) ? <Spice g={g} choose={(id) => sel.selection.toggleOption(g.group.id, id)} />
                  : (
                    <div className="chips">
                      {g.group.options.map((o) => (
                        <label key={o.id} className="chip">
                          <input type={g.control} name={`g-${g.group.id}`} checked={g.selected.includes(o.id)} disabled={!o.available} onChange={() => sel.selection.toggleOption(g.group.id, o.id)} />
                          <span>{o.name}</span>{!o.available ? <> <span className="fig">sold out</span></> : o.priceDelta ? <> <span className="fig">+{price(o.priceDelta, m.currency)}</span></> : null}
                        </label>
                      ))}
                    </div>
                  )}
                {g.problem && <p id={g.ids.problem} className="problem" tabIndex={-1}>{g.problem}</p>}
              </fieldset>
            ))}

            {item.allowInstructions && (
              <div className="field">
                <label htmlFor="item-note">Note for the kitchen <span className="opt-rule">optional</span></label>
                <textarea id="item-note" maxLength={200} rows={2} value={sel.instructions} onChange={(e) => sel.selection.setInstructions(e.target.value)} />
              </div>
            )}
          </div>
        </div>
        {tries > 0 && sel.problem && !sizeMissing && !sel.groups.some((g) => g.problem) && <p className="problem item-problem" role="alert" tabIndex={-1}>{sel.problem}</p>}
        <div className="window-foot">
          <Stepper value={sel.quantity} label="Quantity" max={item.maxQuantity} onLess={() => sel.selection.setQuantity(sel.quantity - 1)} onMore={() => sel.selection.setQuantity(sel.quantity + 1)} />
          <button type="submit" className="btn btn-wide"><span>Add to order</span>{total !== null && <span className="fig">{money(total, m.currency)}</span>}</button>
        </div>
      </form>
    </dialog>
  );
}

/** Drawn as chilies only when it really is a scale: one choice, three to six steps, the name in content/site.ts. */
const isSpice = (g: Group) => sameName(g.group.name, site.spiceGroup) && g.control === 'radio' && g.group.options.length >= 3 && g.group.options.length <= 6;

function Spice({ g, choose }: { g: Group; choose(id: string): void }) {
  const at = g.group.options.findIndex((o) => g.selected.includes(o.id));
  return (
    <div className="spice" style={{ ['--steps' as string]: g.group.options.length }}>
      {g.group.options.map((o, i) => (
        <label key={o.id} className={`heat${i > 0 && i <= at ? ' is-lit' : ''}`} style={{ ['--h' as string]: i }}>
          <input type="radio" name={`g-${g.group.id}`} checked={i === at} disabled={!o.available} onChange={() => choose(o.id)} />
          <Chili />
          <span className="heat-name">{o.name}</span>
        </label>
      ))}
    </div>
  );
}
