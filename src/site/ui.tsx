// What every page can ask of the layout: the colour world, the item window, the order,
// and the way to the menu (from any page).
import { createContext, useContext, useEffect, type MouseEvent, type ReactNode } from 'react';
import type { MenuItem } from '@profitstudio/restaurant-engine';
import type { Flavor, Leads } from '../lib/flavors';
import { navigate } from '../lib/router';

export type Ui = {
  world: Flavor;
  /** Floods the page with a flavor's colour, from that flavor's jar. */
  setWorld(f: Flavor): void;
  leads: Leads;
  openItem(item: MenuItem, flavor: Flavor): void;
  openOrder(): void;
};
export const UiContext = createContext<Ui | null>(null);
export function useUi(): Ui {
  const ui = useContext(UiContext);
  if (!ui) throw new Error('useUi outside <Layout>');
  return ui;
}
/** A page (or a step on it) that lives in one colour. */
export function useWorld(f: Flavor) {
  const { setWorld } = useUi();
  useEffect(() => { setWorld(f); }, [f, setWorld]);
}

export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Scrolls to a section and moves keyboard focus to its heading (without a second jump). */
export function goTo(id: string, focusId?: string) {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
  return true;
}
/** To the menu: a scroll on the home page, a page change (then a scroll) anywhere else. */
export function goToMenu() {
  if (location.pathname === '/' && goTo('menu', 'menu-h')) return;
  navigate('/#menu');
}
/** A plain click only: a new tab, a new window and the like stay the browser's. */
export const plainClick = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0);

export function MenuLink({ className, children, onClick }: { className?: string; children: ReactNode; onClick?(): void }) {
  return (
    <a href="/#menu" className={className} onClick={(e) => {
      if (!plainClick(e)) return;
      e.preventDefault();
      onClick?.();
      goToMenu();
    }}>{children}</a>
  );
}
