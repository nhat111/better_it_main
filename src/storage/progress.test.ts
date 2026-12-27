import { describe, expect, it } from 'vitest';
import { activeDays, streak } from '../lib/date';
import { completeKegel, completePull, emptyProgress, fromLegacy, parseProgress, removeLastMaxTest, resumeIndex, savePullDraft, setPullStage } from './progress';

describe('parseProgress', () => {
  it('returns defaults for junk', () => {
    expect(parseProgress(null)).toEqual(emptyProgress());
    expect(parseProgress('x')).toEqual(emptyProgress());
  });

  it('clamps out-of-range values and drops bad log keys', () => {
    const p = parseProgress({ kegel: { level: 99, sessionsAtLevel: -1, log: { '2026-10-10': 2, nope: 3, '2026-10-09': 'x' } } });
    expect(p.kegel.level).toBe(0);
    expect(p.kegel.sessionsAtLevel).toBe(0);
    expect(p.kegel.log).toEqual({ '2026-10-10': 2 });
  });

  it('migrates the single-file version', () => {
    const p = fromLegacy({ level: 2, lvlDone: 1, log: { '2026-10-10': 1 }, pull: { stage: 1, done: 3, log: {}, max: [{ d: '2026-10-01', v: 0 }] } });
    expect(p?.kegel).toEqual({ level: 2, sessionsAtLevel: 1, log: { '2026-10-10': 1 } });
    expect(p?.pull.stage).toBe(1);
    expect(p?.pull.maxTests).toEqual([{ date: '2026-10-01', reps: 0 }]);
  });
});

describe('completing sessions', () => {
  it('levels kegel up after 6 training days and resets the counter', () => {
    let p = emptyProgress();
    const ups: boolean[] = [];
    for (let i = 1; i <= 6; i++) {
      const r = completeKegel(p, `2026-10-0${i}`);
      p = r.next;
      ups.push(r.leveledUp);
    }
    expect(ups).toEqual([false, false, false, false, false, true]);
    expect(p.kegel.level).toBe(1);
    expect(p.kegel.sessionsAtLevel).toBe(0);
  });

  it('logs extra sessions on the same day without counting them', () => {
    let p = emptyProgress();
    for (let i = 0; i < 10; i++) p = completePull(completeKegel(p, '2026-10-10').next, '2026-10-10').next;
    expect(p.kegel).toEqual({ level: 0, sessionsAtLevel: 1, log: { '2026-10-10': 10 } });
    expect(p.pull).toMatchObject({ stage: 0, sessionsAtStage: 1, log: { '2026-10-10': 10 } });
  });

  it('stays on the last level', () => {
    const p = emptyProgress();
    p.kegel.level = 7;
    const { next, leveledUp } = completeKegel(p, '2026-10-10');
    expect(leveledUp).toBe(false);
    expect(next.kegel.level).toBe(7);
  });

  it('asks for a goal check after 6 pull-up sessions, and only moves on when told to', () => {
    let p = emptyProgress();
    const ready: boolean[] = [];
    for (let i = 0; i < 7; i++) {
      const r = completePull(p, `2026-10-0${i + 1}`);
      p = r.next;
      ready.push(r.ready);
    }
    expect(ready).toEqual([false, false, false, false, false, true, true]);
    expect(p.pull.stage).toBe(0);
    expect(setPullStage(p, 1).pull).toMatchObject({ stage: 1, sessionsAtStage: 0, placed: true, log: p.pull.log });
    p.pull.stage = 3;
    expect(completePull(p, '2026-10-09').ready).toBe(false);
  });
});

describe('unfinished pull-up session', () => {
  const day = '2026-10-10';

  it('has nothing to resume before the first set is done', () => {
    expect(savePullDraft(emptyProgress(), day, 0).pull.draft).toBeNull();
  });

  it('resumes at the set after a rest, on the same day and stage only', () => {
    const p = savePullDraft(emptyProgress(), day, 1);
    expect(resumeIndex(p, day)).toBe(2);
    expect(resumeIndex(p, '2026-10-11')).toBeNull();
    expect(resumeIndex({ ...p, pull: { ...p.pull, stage: 1 } }, day)).toBeNull();
  });

  it('survives a save and reload, and is cleared on completion', () => {
    const p = savePullDraft(emptyProgress(), day, 4);
    expect(parseProgress(JSON.parse(JSON.stringify(p)))).toEqual(p);
    expect(completePull(p, day).next.pull.draft).toBeNull();
  });

  it('drops drafts that do not point at a set', () => {
    for (const draft of [{ date: day, stage: 0, index: 1 }, { date: day, stage: 0, index: 999 }, { date: day, stage: 9, index: 2 }, { date: 'x', stage: 0, index: 2 }, 5])
      expect(parseProgress({ pull: { draft } }).pull.draft).toBeNull();
  });
});

describe('max tests', () => {
  it('removes only the latest result', () => {
    const p = emptyProgress();
    p.pull.maxTests = [{ date: '2026-10-01', reps: 1 }, { date: '2026-10-10', reps: 50 }];
    expect(removeLastMaxTest(p).pull.maxTests).toEqual([{ date: '2026-10-01', reps: 1 }]);
  });
});

describe('streaks', () => {
  const today = new Date(2026, 9, 10);
  it('counts back from today, or from yesterday if today is empty', () => {
    expect(streak({ '2026-10-10': 1, '2026-10-09': 2, '2026-10-07': 1 }, today)).toBe(2);
    expect(streak({ '2026-10-09': 1, '2026-10-08': 1 }, today)).toBe(2);
    expect(streak({ '2026-10-08': 1 }, today)).toBe(0);
  });
  it('counts active days in a window', () => {
    expect(activeDays({ '2026-10-10': 1, '2026-10-04': 1, '2026-10-03': 1 }, today, 7)).toBe(2);
  });
});
