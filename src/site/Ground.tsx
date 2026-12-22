// The ground of the whole page: one colour at a time. When the flavor changes, the new colour
// floods out of that flavor's jar and covers the old one (a circle that only scales).
import { useCallback, useEffect, useRef, useState } from 'react';
import { GROUND, type Flavor } from '../lib/flavors';
import { calm } from './ui';

const paint = (attr: 'ground' | 'world', f: Flavor) => { document.documentElement.dataset[attr] = f; };

export function useGround() {
  const [world, set] = useState<Flavor>('sour');
  const now = useRef<Flavor>('sour');
  const [flood, setFlood] = useState<{ id: number; to: Flavor; x: number; y: number; r: number } | null>(null);
  const timers = useRef<number[]>([]);
  const setWorld = useCallback((f: Flavor) => {
    if (now.current === f) return;
    // A second press while the first colour is still running: that colour is down, start from it.
    paint('ground', now.current); paint('world', now.current);
    now.current = f;
    set(f);
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', GROUND[f]);
    if (calm()) { paint('ground', f); paint('world', f); setFlood(null); return; }
    const jar = document.querySelector(`.counter [data-jar="${f}"]`)?.getBoundingClientRect();
    const w = window.innerWidth, h = window.innerHeight;
    const x = jar?.width ? jar.left + jar.width / 2 : w / 2, y = jar?.width ? jar.top + 20 : h;
    const r = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 24;
    setFlood({ id: Date.now(), to: f, x, y, r });
    timers.current = [
      window.setTimeout(() => paint('world', f), 170),
      window.setTimeout(() => { paint('ground', f); setFlood(null); }, 560),
    ];
  }, []);
  useEffect(() => { paint('ground', now.current); paint('world', now.current); const t = timers; return () => t.current.forEach((x) => window.clearTimeout(x)); }, []);
  const layer = flood && (
    <div className="flood" aria-hidden="true"><span key={flood.id} data-world={flood.to} style={{ left: flood.x, top: flood.y, ['--r' as string]: flood.r / 100 }} /></div>
  );
  return { world, setWorld, layer };
}
