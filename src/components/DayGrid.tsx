import { vi } from '../i18n/vi';
import { dayKey, type DayLog } from '../lib/date';

/** `days` in rows of 7: shaded by Kegel sessions, a dot on pull-up days, a dashed ring on `plan` (the next suggested pull-up day). */
export function DayGrid({ kegel, pull, today, days, plan }: { kegel: DayLog; pull: DayLog; today: Date; days: Date[]; plan?: Date }) {
  return (
    <div className="daygrid">
      {days.slice(0, 7).map((d) => <span key={d.getDay()} className="weekday" aria-hidden="true">{vi.weekdays[d.getDay()]}</span>)}
      {days.map((d) => {
        const k = kegel[dayKey(d)] ?? 0;
        const p = pull[dayKey(d)] ?? 0;
        const planned = plan !== undefined && dayKey(plan) === dayKey(d);
        const label = vi.progress.dayLabel(`${d.getDate()}/${d.getMonth() + 1}`, k, p) + (planned ? `, ${vi.progress.planned}` : '');
        return (
          <div key={dayKey(d)} role="img" aria-label={label} title={label} className={`day${k === 1 ? ' d1' : k >= 2 ? ' d2' : ''}${p ? ' bar' : ''}${planned ? ' plan' : ''}${dayKey(d) === dayKey(today) ? ' today' : ''}`}>
            {d.getDate()}
          </div>
        );
      })}
    </div>
  );
}
