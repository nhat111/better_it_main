import { vi } from '../i18n/vi';

/** Corrects the reps of the set just finished, shown during the rest. */
export function LastSetStepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="stepper" role="group" aria-label={vi.pull.lastSet}>
      <span className="muted small">{vi.pull.lastSet}</span>
      <div>
        <button type="button" aria-label={vi.pull.fewer} disabled={value <= 0} onClick={() => onChange(value - 1)}>−</button>
        <b aria-live="polite">{value}</b>
        <button type="button" aria-label={vi.pull.more} disabled={value >= 100} onClick={() => onChange(value + 1)}>+</button>
      </div>
    </div>
  );
}
