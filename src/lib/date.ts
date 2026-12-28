/** Local-date key `YYYY-MM-DD` (the user's own calendar day, not UTC). */
export function dayKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

export type DayLog = Record<string, number>;

/**
 * Consecutive days with at least one session, ending today, or ending
 * yesterday when today has none yet (the streak is still alive until midnight).
 */
export function streak(log: DayLog, today: Date): number {
  let d = log[dayKey(today)] ? today : addDays(today, -1);
  let n = 0;
  while (log[dayKey(d)]) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Number of distinct days with a session in the last `days` days, today included. */
export function activeDays(log: DayLog, today: Date, days: number): number {
  let n = 0;
  for (let i = 0; i < days; i++) if (log[dayKey(addDays(today, -i))]) n++;
  return n;
}

/** Oldest first: the last `n` days ending today. */
export function lastDays(today: Date, n: number): Date[] {
  return Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
}

/** Monday to Sunday of the week `today` is in. */
export function weekOf(today: Date): Date[] {
  const monday = addDays(today, -((today.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/**
 * First day from today on that suits a pull-up session: nothing that day or
 * the day before, and at most 3 sessions in any 7 days with it included.
 */
export function nextPullDay(log: DayLog, today: Date): Date {
  let d = today;
  while (log[dayKey(d)] || log[dayKey(addDays(d, -1))] || activeDays(log, d, 7) >= 3) d = addDays(d, 1);
  return d;
}

export function totalSessions(log: DayLog): number {
  return Object.values(log).reduce((a, b) => a + b, 0);
}

/** Sessions per day of two programs together. */
export function mergeLogs(a: DayLog, b: DayLog): DayLog {
  const out = { ...a };
  for (const [day, n] of Object.entries(b)) out[day] = (out[day] ?? 0) + n;
  return out;
}

/** `DD/MM` for short labels. */
export function shortDate(key: string): string {
  return `${key.slice(8, 10)}/${key.slice(5, 7)}`;
}
