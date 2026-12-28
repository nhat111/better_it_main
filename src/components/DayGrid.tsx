import { vi } from '../i18n/vi';
import { dayKey, lastDays, type DayLog } from '../lib/date';

/** The last `days` days in rows of 7: shaded by Kegel sessions, with a dot on pull-up days. */
export function DayGrid({ kegel, pull, today, days }: { kegel: DayLog; pull: DayLog; today: Date; days: number }) {
  const list = lastDays(today, days);
  return (
    <div className="daygrid">
      {list.slice(0, 7).map((d) => <span key={d.getDay()} className="weekday" aria-hidden="true">{vi.weekdays[d.getDay()]}</span>)}
      {list.map((d, i) => {
        const k = kegel[dayKey(d)] ?? 0;
        const p = pull[dayKey(d)] ?? 0;
        const label = vi.progress.dayLabel(`${d.getDate()}/${d.getMonth() + 1}`, k, p);
        return (
          <div key={dayKey(d)} role="img" aria-label={label} title={label} className={`day${k === 1 ? ' d1' : k >= 2 ? ' d2' : ''}${p ? ' bar' : ''}${i === list.length - 1 ? ' today' : ''}`}>
            {d.getDate()}
          </div>
        );
      })}
    </div>
  );
}
