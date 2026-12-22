import type { OrderingStatus } from '@profitstudio/restaurant-engine';
import { timeIn } from '../lib/format';

/** Whether orders are taken right now and how long they take. The engine decides every fact; this only says it. */
export function statusWords(s: OrderingStatus): { tone: 'open' | 'wait' | 'off'; head: string; detail: string } {
  const tz = s.timeZone;
  const { pickup, delivery } = s.methods;
  if (s.mode === 'off') return { tone: 'off', head: 'Online ordering is off', detail: 'Call us, or order at the counter.' };
  if (s.mode === 'paused') {
    return { tone: 'wait', head: 'Orders paused', detail: `${s.pauseMessage || 'The woks are full. Give us a moment.'}${s.pauseUntil ? ` Back around ${timeIn(s.pauseUntil, tz)}.` : ''}` };
  }
  if (!s.openNow) {
    const ahead = s.scheduling.daysAhead > 0 || s.scheduling.laterToday;
    return { tone: 'wait', head: 'Closed right now', detail: s.nextOpenAt ? `Opens ${timeIn(s.nextOpenAt, tz, true)}.${ahead ? ' You can order ahead.' : ''}` : 'We are not taking orders today.' };
  }
  const ready = [pickup.enabled && `${pickup.prepMinutes}\u00a0min to pick up`, delivery.enabled && `${delivery.prepMinutes}\u00a0min delivered`].filter(Boolean).join(', ');
  return { tone: 'open', head: 'Taking orders', detail: ready ? `About ${ready}.` : '' };
}

export function StatusLine({ status }: { status: OrderingStatus }) {
  const w = statusWords(status);
  return <p className={`status is-${w.tone}`} role="status"><strong>{w.head}.</strong> {w.detail}</p>;
}
