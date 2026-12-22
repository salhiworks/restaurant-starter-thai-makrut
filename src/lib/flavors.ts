// The four flavors: the website's four colour worlds. Which flavor leads a dish is website content
// (Website page → "Which flavor leads"), never a filter: every item the engine lists is always shown.
import type { MenuCategory, MenuItem } from '@profitstudio/restaurant-engine';

export const FLAVORS = ['sour', 'salty', 'hot', 'sweet'] as const;
export type Flavor = (typeof FLAVORS)[number];
export const isFlavor = (x: unknown): x is Flavor => (FLAVORS as readonly unknown[]).includes(x);

/** Each world's ground, for the browser's own bar (theme-color). styles.css holds the full palettes. */
export const GROUND: Record<Flavor, string> = { sour: '#c6e03a', salty: '#dd8327', hot: '#d7261e', sweet: '#ff8fa3' };
/** What stands in each jar of the caddy, for people who cannot see it. */
export const JAR: Record<Flavor, string> = { sour: 'chilies in vinegar', salty: 'fish sauce', hot: 'chili flakes', sweet: 'sugar' };

const plain = (s: unknown) => String(s ?? '').trim().toLowerCase();
export type Leads = Map<string, Flavor>;
export function leadsFrom(rows: Record<string, unknown>[]): Leads {
  const m: Leads = new Map();
  for (const r of rows) { const k = plain(r.name); if (k && isFlavor(r.flavor)) m.set(k, r.flavor); }
  return m;
}
/** A category's flavor: the owner's choice, or the four in turn. */
export const categoryFlavor = (leads: Leads, cat: Pick<MenuCategory, 'name'>, index: number): Flavor => leads.get(plain(cat.name)) ?? FLAVORS[index % 4]!;
/** A dish's flavor: its own line in the list, or its category's. */
export const dishFlavor = (leads: Leads, item: Pick<MenuItem, 'name'>, fallback: Flavor): Flavor => leads.get(plain(item.name)) ?? fallback;
export const sameName = (a: string, b: string) => plain(a) === plain(b);

/**
 * Bowlby One's own advance widths (thousandths of an em), so a word can be set to an exact width
 * with no measuring in the browser: the right size on the first paint, and nothing moves later.
 */
const ADVANCE: Record<string, number> = {
  A: 800, B: 767, C: 760, D: 805, E: 638, F: 618, G: 821, H: 808, I: 411, J: 675, K: 804, L: 618, M: 1071, N: 843, O: 803, P: 746, Q: 802, R: 762, S: 725, T: 644, U: 789, V: 759, W: 1040, X: 781, Y: 744, Z: 681,
  0: 714, 1: 771, 2: 712, 3: 710, 4: 700, 5: 717, 6: 711, 7: 714, 8: 708, 9: 711, '&': 886, "'": 392, '’': 392, '!': 387, '?': 547, '.': 378, ',': 359, '-': 419, ' ': 350,
};
/** A word's width in ems. */
export const ems = (word: string) => Math.max([...word.toUpperCase()].reduce((n, ch) => n + (ADVANCE[ch] ?? 780), 0) / 1000, 0.4);
/** A phone sets the word in two rows: SO/UR, SAL/TY, HO/T, SWE/ET. */
export function rows(word: string): [string, string] {
  const w = [...word.trim()];
  const space = word.trim().indexOf(' ');
  const at = space > 0 ? space : Math.ceil(w.length / 2);
  return [w.slice(0, at).join('').trim(), w.slice(at).join('').trim()];
}
