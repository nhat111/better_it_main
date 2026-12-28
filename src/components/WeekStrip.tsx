import { vi } from '../i18n/vi';
import { dayKey, nextPullDay, shortDate, weekOf, type DayLog } from '../lib/date';

/** This week at a glance: Kegel and pull-up days, and when to pull next. */
export function WeekStrip({ kegel, pull, today }: { kegel: DayLog; pull: DayLog; today: Date }) {
  const now = dayKey(today);
  const next = nextPullDay(pull, today);
  const nextKey = dayKey(next);
  return (
    <section className="card" aria-labelledby="week-h">
      <h2 id="week-h" className="h2">{vi.home.week}</h2>
      <ol className="week">
        {weekOf(today).map((d) => {
          const k = dayKey(d);
          const name = vi.home.weekdays[d.getDay()];
          return (
            <li key={k} className={k === now ? 'today' : ''} aria-label={vi.home.dayLabel(name, kegel[k] ?? 0, Boolean(pull[k]), k === nextKey)}>
              <span>{name}</span>
              <i className={kegel[k] ? 'on' : ''}>K</i>
              <i className={pull[k] ? 'on bar' : k === nextKey ? 'plan' : ''}>X</i>
            </li>
          );
        })}
      </ol>
      <p className="muted small">
        {nextKey !== now && <>{vi.home.nextPull(`${vi.home.weekdays[next.getDay()]} ${shortDate(nextKey)}`)} </>}
        {vi.home.weekLegend}
      </p>
    </section>
  );
}
