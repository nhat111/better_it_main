import { vi } from '../i18n/vi';
import { Icon } from './Icon';

interface Props {
  /** Step names; read out and shown in the page heading, not on the track. */
  items: string[];
  /** Index the user is training at. */
  current: number;
  /** Index whose details are shown below (may differ from current). */
  viewing: number;
  onView: (i: number) => void;
  /** Days or sessions done / needed at the current step. */
  done: number;
  need: number;
  /** What `done` counts, e.g. days or sessions. */
  unit: string;
  disabled?: boolean;
  label: string;
}

/**
 * The whole program as one track: finished steps get a check, the current one a
 * ring that fills up. Tapping a step only previews it; switching is a separate,
 * explicit action so a stray tap never resets progress.
 */
export function Roadmap({ items, current, viewing, onView, done, need, unit, disabled, label }: Props) {
  return (
    <ol className="roadmap" aria-label={label}>
      {items.map((title, i) => {
        const state = i < current ? 'past' : i === current ? 'now' : 'next';
        return (
          <li key={title} className={i <= current ? 'rm-reached' : ''}>
            <button
              type="button"
              className={`rm-step rm-${state}${i === viewing ? ' rm-viewing' : ''}`}
              aria-label={`${i + 1}. ${title}${state === 'now' ? ` · ${vi.roadmap.sessions(Math.min(done, need), need, unit)}` : ''}`}
              aria-pressed={i === viewing}
              aria-current={i === current ? 'step' : undefined}
              disabled={disabled && i !== viewing}
              onClick={() => onView(i)}
            >
              <span className="rm-dot" style={state === 'now' ? ({ '--done': `${Math.min(1, done / need) * 100}%` } as React.CSSProperties) : undefined}>
                <span>{state === 'past' ? <Icon name="check" size={14} /> : i + 1}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
