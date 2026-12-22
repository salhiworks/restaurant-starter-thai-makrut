export function CloseButton({ onClick }: { onClick(): void }) {
  return (
    <button type="button" className="round close" aria-label="Close" onClick={onClick}>
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg>
    </button>
  );
}
/** A bird's eye chili, drawn: filled once the level reaches it. */
export function Chili() {
  return (
    <svg className="chili" viewBox="0 0 30 64" aria-hidden="true">
      <path className="chili-body" d="M8.5 19C5 30 6 46 17.5 61c3.500-1 5.500-3 6-6C17 45 23 30 21.500 19c-3-3.500-10-3.500-13 0Z" />
      <path className="chili-stem" d="M15 16C15 10 17 6 23 3M8 20c2-5.500 12-5.500 14 0-3.500-1.500-4.500-.5-7 1.500C12.500 19.500 11 18.500 8 20Z" />
    </svg>
  );
}
export function Stepper({ value, label, onLess, onMore, max, removes }: { value: number; label: string; onLess(): void; onMore(): void; max?: number; /** In the order: what one fewer than one does. */ removes?: string }) {
  const last = value <= 1;
  return (
    <div className="stepper" role="group" aria-label={removes ? `Quantity of ${removes}` : label}>
      <button type="button" className="round" disabled={last && !removes} onClick={onLess} aria-label={removes ? (last ? `Remove ${removes}` : `One fewer ${removes}`) : 'One fewer'}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d={last && removes ? 'M4 6h12M8 6V4h4v2M6 6l.7 10h6.600L14 6' : 'M4.500 10h11'} /></svg>
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" className="round" disabled={max !== undefined && value >= max} onClick={onMore} aria-label={removes ? `One more ${removes}` : 'One more'}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4.500v11M4.500 10h11" /></svg>
      </button>
    </div>
  );
}
