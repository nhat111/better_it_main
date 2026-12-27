import { useState } from 'react';
import { DayGrid } from '../components/DayGrid';
import { vi } from '../i18n/vi';
import { activeDays, dayKey, shortDate, streak, totalSessions } from '../lib/date';
import { EXERCISES, STAGES, type ExerciseKey } from '../programs/pullup';
import { bestSet, removeLastMaxTest, update, useProgress } from '../storage/progress';
import { useToday } from '../lib/useToday';

/** Exercises measured in seconds rather than reps. */
const TIMED = new Set(STAGES.flatMap((s) => s.exercises).filter((e) => e.hold).map((e) => e.key));

export function ProgressPage() {
  const { kegel, pull } = useProgress();
  const today = useToday();
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const v = Number(input);
    if (input.trim() === '' || !Number.isInteger(v) || v < 0 || v > 100) {
      setError(true);
      return;
    }
    setError(false);
    setInput('');
    setConfirmDelete(false);
    update((p) => ({ ...p, pull: { ...p.pull, maxTests: [...p.pull.maxTests, { date: dayKey(new Date()), reps: v }] } }));
  };

  const tests = pull.maxTests.slice(-8);
  const results = (Object.keys(EXERCISES) as ExerciseKey[]).flatMap((key) => {
    const list = pull.results[key];
    return list ? [{ key, best: bestSet(list), latest: list[list.length - 1], unit: TIMED.has(key) ? vi.pull.seconds : vi.pull.reps }] : [];
  });
  const latest = tests[tests.length - 1];
  const best = Math.max(1, ...tests.map((t) => t.reps));

  return (
    <div className="page">
      <h1 className="h1">{vi.progress.title}</h1>

      <section className="card">
        <h2 className="h2">{vi.progress.kegelLog}</h2>
        <div className="stats3">
          <div><b>{streak(kegel.log, today)}</b><span>{vi.progress.streak}</span></div>
          <div><b>{totalSessions(kegel.log)}</b><span>{vi.progress.total}</span></div>
          <div><b>{kegel.level + 1}</b><span>{vi.progress.level}</span></div>
        </div>
        <DayGrid log={kegel.log} today={today} />
        <p className="muted small">{vi.progress.legend}</p>
      </section>

      <section className="card">
        <h2 className="h2">{vi.progress.pullLog}</h2>
        <div className="stats3">
          <div><b>{activeDays(pull.log, today, 7)}/3</b><span>{vi.progress.week}</span></div>
          <div><b>{totalSessions(pull.log)}</b><span>{vi.progress.total}</span></div>
          <div><b>{pull.stage + 1}</b><span>{vi.progress.stage}</span></div>
        </div>
        <DayGrid log={pull.log} today={today} />
      </section>

      <section className="card" aria-labelledby="results-h">
        <h2 id="results-h" className="h2">{vi.progress.resultsTitle}</h2>
        {results.length === 0 ? (
          <p className="muted small">{vi.progress.resultsEmpty}</p>
        ) : (
          <ul className="results">
            {results.map((r) => (
              <li key={r.key}>
                <span className="exname">{EXERCISES[r.key].name}</span>
                <span className="small">{vi.progress.best(r.best, r.unit)}</span>
                <span className="muted small mono">{shortDate(r.latest.date)}: {vi.pull.setList(r.latest.sets)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card" aria-labelledby="max-h">
        <h2 id="max-h" className="h2">{vi.progress.maxTitle}</h2>
        <p className="muted small">{vi.progress.maxHelp}</p>
        <form className="row" onSubmit={save}>
          <input
            id="max-input"
            className="input"
            type="number"
            min={0}
            max={100}
            inputMode="numeric"
            placeholder="0"
            aria-label={vi.progress.maxLabel}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button className="btn" type="submit">{vi.progress.maxSave}</button>
        </form>
        {error && <p className="error small">{vi.progress.maxInvalid}</p>}
        {tests.length === 0 ? (
          <p className="muted small">{vi.progress.maxEmpty}</p>
        ) : (
          <div className="bars" role="list">
            {tests.map((t, i) => (
              <div key={`${t.date}-${i}`} className="bar-col" role="listitem" aria-label={`${shortDate(t.date)}: ${t.reps} ${vi.progress.reps}`}>
                <span className="bar-val">{t.reps}</span>
                <span className="bar-fill" style={{ height: `${Math.max(4, (t.reps / best) * 100)}%` }} />
                <span className="bar-label">{shortDate(t.date)}</span>
              </div>
            ))}
          </div>
        )}
        {latest && !confirmDelete && (
          <button type="button" className="link-btn small" onClick={() => setConfirmDelete(true)}>{vi.progress.maxDelete}</button>
        )}
        {latest && confirmDelete && (
          <div className="confirm" role="alertdialog" aria-label={vi.progress.maxDelete}>
            <p>{vi.progress.maxDeleteConfirm(shortDate(latest.date), latest.reps)}</p>
            <div className="row">
              <button type="button" className="btn danger" onClick={() => { update(removeLastMaxTest); setConfirmDelete(false); }}>
                {vi.settings.resetYes}
              </button>
              <button type="button" className="btn ghost" onClick={() => setConfirmDelete(false)}>{vi.settings.resetNo}</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
