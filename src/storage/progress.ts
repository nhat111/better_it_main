import type { VoiceName } from '../voice/clips';
import { useSyncExternalStore } from 'react';
import type { DayLog } from '../lib/date';
import { KEGEL_LEVELS, KEGEL_DAYS_TO_LEVEL_UP } from '../programs/kegel';
import { EXERCISES, type ExerciseKey, type ProgramKey, PROGRAMS, readyForNextStage, resumePoint } from '../programs/pullup';

// All user data lives in one localStorage object. No accounts, nothing leaves
// the device unless the user exports it from Settings.

export const STORAGE_KEY = 'bm:progress:v1';
/** Key used by the first single-file version of the app. */
const LEGACY_KEY = 'kegelCoach.v1';

export type Theme = 'auto' | 'light' | 'dark';

export interface MaxTest {
  date: string;
  reps: number;
}

/** What was done on one day for one exercise: reps or seconds held, per set. */
export interface ExerciseResult {
  date: string;
  sets: number[];
}
/** Oldest first. */
export type ExerciseResults = Partial<Record<ExerciseKey, ExerciseResult[]>>;
const MAX_RESULTS = 100;

/** An unfinished bar session: the step to continue from, valid on `date` only. */
export interface PullDraft {
  date: string;
  stage: number;
  index: number;
}

/** Where the user is in one bar program. */
export interface ProgramState {
  stage: number;
  sessionsAtStage: number;
  log: DayLog;
  draft: PullDraft | null;
}

export interface Progress {
  version: 1;
  /** `sessionsAtLevel` counts training days; the name is kept for stored data. */
  kegel: { level: number; sessionsAtLevel: number; log: DayLog };
  /** `lowBar`: the bar is so low that the feet reach the floor. `placed`: the starting-stage check was answered or skipped. `results` holds the exercises of both bar programs. */
  pull: ProgramState & { lowBar: boolean; placed: boolean; maxTests: MaxTest[]; results: ExerciseResults };
  /** Parallel bars. */
  dip: ProgramState;
  /** `handsFree`: pull-up sets start, count and end on their own. */
  prefs: { sound: boolean; voice: boolean; voiceName: VoiceName; music: boolean; handsFree: boolean; installHintDismissed: boolean; theme: Theme };
}

export function emptyProgress(): Progress {
  return {
    version: 1,
    kegel: { level: 0, sessionsAtLevel: 0, log: {} },
    pull: { lowBar: false, placed: false, stage: 0, sessionsAtStage: 0, log: {}, maxTests: [], draft: null, results: {} },
    dip: { stage: 0, sessionsAtStage: 0, log: {}, draft: null },
    prefs: { sound: true, voice: false, voiceName: 'female', music: true, handsFree: true, installHintDismissed: false, theme: 'auto' },
  };
}

// ---------- validation (shared by localStorage reads and imports) ----------

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function int(v: unknown, min: number, max: number, fallback: number): number {
  return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : fallback;
}

function dayLog(v: unknown): DayLog {
  const out: DayLog = {};
  if (!isObj(v)) return out;
  for (const [k, n] of Object.entries(v)) if (DAY.test(k) && typeof n === 'number' && Number.isFinite(n) && n >= 1) out[k] = Math.floor(n);
  return out;
}

function pullDraft(v: unknown, program: ProgramKey): PullDraft | null {
  if (!isObj(v) || typeof v.date !== 'string' || !DAY.test(v.date)) return null;
  const stage = int(v.stage, 0, PROGRAMS[program].length - 1, -1);
  const index = int(v.index, 1, 1000, -1);
  // Must still point at a set, even if the program changed since it was saved.
  if (stage < 0 || resumePoint(PROGRAMS[program][stage], index) !== index) return null;
  return { date: v.date, stage, index };
}

function exerciseResults(v: unknown): ExerciseResults {
  const out: ExerciseResults = {};
  if (!isObj(v)) return out;
  for (const key of Object.keys(EXERCISES) as ExerciseKey[]) {
    const list = v[key];
    if (!Array.isArray(list)) continue;
    const ok = list
      .filter((r): r is ExerciseResult => isObj(r) && typeof r.date === 'string' && DAY.test(r.date) && Array.isArray(r.sets) && r.sets.length > 0)
      .map((r) => ({ date: r.date, sets: r.sets.slice(0, 20).map((n) => int(n, 0, 1000, 0)) }));
    if (ok.length > 0) out[key] = ok.slice(-MAX_RESULTS);
  }
  return out;
}

function programState(v: Record<string, unknown>, program: ProgramKey): ProgramState {
  return {
    stage: int(v.stage, 0, PROGRAMS[program].length - 1, 0),
    sessionsAtStage: int(v.sessionsAtStage, 0, 1000, 0),
    log: dayLog(v.log),
    draft: pullDraft(v.draft, program),
  };
}

/** Turns anything into a valid Progress, keeping whatever parts are usable. */
export function parseProgress(raw: unknown): Progress {
  const p = emptyProgress();
  if (!isObj(raw)) return p;
  if (isObj(raw.kegel)) {
    p.kegel.level = int(raw.kegel.level, 0, KEGEL_LEVELS.length - 1, 0);
    p.kegel.sessionsAtLevel = int(raw.kegel.sessionsAtLevel, 0, 1000, 0);
    p.kegel.log = dayLog(raw.kegel.log);
  }
  if (isObj(raw.pull)) {
    p.pull.lowBar = raw.pull.lowBar === true;
    p.pull.placed = raw.pull.placed === true;
    Object.assign(p.pull, programState(raw.pull, 'pull'));
    if (Array.isArray(raw.pull.maxTests)) {
      p.pull.maxTests = raw.pull.maxTests
        .filter((t): t is MaxTest => isObj(t) && typeof t.date === 'string' && DAY.test(t.date) && typeof t.reps === 'number')
        .map((t) => ({ date: t.date, reps: int(t.reps, 0, 100, 0) }));
    }
    p.pull.results = exerciseResults(raw.pull.results);
  }
  if (isObj(raw.dip)) p.dip = programState(raw.dip, 'dip');
  if (isObj(raw.prefs)) {
    p.prefs.sound = raw.prefs.sound !== false;
    p.prefs.voice = raw.prefs.voice === true;
    if (raw.prefs.voiceName === 'male') p.prefs.voiceName = 'male';
    p.prefs.music = raw.prefs.music !== false;
    p.prefs.handsFree = raw.prefs.handsFree !== false;
    p.prefs.installHintDismissed = raw.prefs.installHintDismissed === true;
    if (raw.prefs.theme === 'light' || raw.prefs.theme === 'dark') p.prefs.theme = raw.prefs.theme;
  }
  return p;
}

/** Maps the single-file version's data ({level, lvlDone, log, pull}) to v1. */
export function fromLegacy(raw: unknown): Progress | null {
  if (!isObj(raw) || typeof raw.level !== 'number') return null;
  const pull = isObj(raw.pull) ? raw.pull : {};
  return parseProgress({
    kegel: { level: raw.level, sessionsAtLevel: raw.lvlDone, log: raw.log },
    pull: {
      stage: pull.stage,
      sessionsAtStage: pull.done,
      log: pull.log,
      maxTests: Array.isArray(pull.max) ? pull.max.map((m: unknown) => (isObj(m) ? { date: m.d, reps: m.v } : null)) : [],
    },
  });
}

// ---------- pure updates ----------
// Every session is logged, but only the first one of a day moves the program
// forward: muscles need days, not more sessions, to be ready for the next step.

export function completeKegel(p: Progress, day: string): { next: Progress; leveledUp: boolean } {
  const k = p.kegel;
  let level = k.level;
  let sessionsAtLevel = k.sessionsAtLevel + (k.log[day] ? 0 : 1);
  let leveledUp = false;
  if (sessionsAtLevel >= KEGEL_DAYS_TO_LEVEL_UP && level < KEGEL_LEVELS.length - 1) {
    level++;
    sessionsAtLevel = 0;
    leveledUp = true;
  }
  const log = { ...k.log, [day]: (k.log[day] ?? 0) + 1 };
  return { next: { ...p, kegel: { level, sessionsAtLevel, log } }, leveledUp };
}

// The functions below work on either bar program.

export function completePull(p: Progress, day: string, program: ProgramKey = 'pull'): { next: Progress; ready: boolean } {
  const u = p[program];
  const sessionsAtStage = u.sessionsAtStage + (u.log[day] ? 0 : 1);
  const log = { ...u.log, [day]: (u.log[day] ?? 0) + 1 };
  return { next: { ...p, [program]: { ...u, sessionsAtStage, log, draft: null } }, ready: readyForNextStage(u.stage, sessionsAtStage, program) };
}

/** Starts a stage from its first session. */
export function setPullStage(p: Progress, stage: number, program: ProgramKey = 'pull'): Progress {
  const next: Progress = { ...p, [program]: { ...p[program], stage, sessionsAtStage: 0, draft: null } };
  return program === 'pull' ? { ...next, pull: { ...next.pull, placed: true } } : next;
}

/** Remembers how far today's session got (step `index` was just reached). */
export function savePullDraft(p: Progress, day: string, index: number, program: ProgramKey = 'pull'): Progress {
  const { stage } = p[program];
  const at = resumePoint(PROGRAMS[program][stage], index);
  const draft = at === null ? null : { date: day, stage, index: at };
  return { ...p, [program]: { ...p[program], draft } };
}

/** Step to continue from, or null when there is nothing to resume today. */
export function resumeIndex(p: Progress, day: string, program: ProgramKey = 'pull'): number | null {
  const { draft: d, stage } = p[program];
  return d && d.date === day && d.stage === stage ? d.index : null;
}

/**
 * Saves the result of set `set` (1-based). Also used to correct the set just
 * done; later sets of the same day are dropped, so redoing a session replaces it.
 */
export function recordSet(p: Progress, day: string, key: ExerciseKey, set: number, value: number): Progress {
  const list = p.pull.results[key] ?? [];
  const sets = list.find((r) => r.date === day)?.sets ?? [];
  const entry = { date: day, sets: [...sets.slice(0, set - 1), Math.min(1000, Math.max(0, value))] };
  const results = { ...p.pull.results, [key]: [...list.filter((r) => r.date !== day), entry].slice(-MAX_RESULTS) };
  return { ...p, pull: { ...p.pull, results } };
}

/** The most recent result from a day before `day`. */
export function previousResult(p: Progress, key: ExerciseKey, day: string): ExerciseResult | null {
  return p.pull.results[key]?.findLast((r) => r.date < day) ?? null;
}

export function bestSet(results: readonly ExerciseResult[]): number {
  return Math.max(0, ...results.flatMap((r) => r.sets));
}

export function removeLastMaxTest(p: Progress): Progress {
  return { ...p, pull: { ...p.pull, maxTests: p.pull.maxTests.slice(0, -1) } };
}

// ---------- store ----------

function read(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return parseProgress(JSON.parse(raw));
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) return fromLegacy(JSON.parse(legacy)) ?? emptyProgress();
  } catch {
    /* blocked or corrupt storage: start fresh */
  }
  return emptyProgress();
}

let state: Progress | null = null;
const listeners = new Set<() => void>();

/**
 * Drops the in-memory copy after another tab (or the installed app next to a
 * browser tab) saved, so the next update builds on the latest data instead of
 * overwriting it. Wired to the `storage` event in main.tsx.
 */
export function reloadProgress(): void {
  state = null;
  listeners.forEach((l) => l());
}

function current(): Progress {
  if (!state) state = read();
  return state;
}

export function setProgress(next: Progress): void {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: keep the in-memory copy */
  }
  listeners.forEach((l) => l());
}

export function getProgress(): Progress {
  return current();
}

export function useProgress(): Progress {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    current,
  );
}

export function update(fn: (p: Progress) => Progress): void {
  setProgress(fn(current()));
}

export function exportProgress(): string {
  return JSON.stringify(current(), null, 2);
}

/** Replaces all data with an exported file's contents. Throws on invalid JSON. */
export function importProgress(text: string): void {
  const raw: unknown = JSON.parse(text);
  if (!isObj(raw) || raw.version !== 1) throw new Error('not a progress file');
  setProgress(parseProgress(raw));
}

export function resetProgress(): void {
  const prefs = current().prefs;
  setProgress({ ...emptyProgress(), prefs });
}
