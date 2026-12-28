import { vi } from '../i18n/vi';
import { buildKegelPhases, KEGEL_LEVELS, type KegelLevel, type KegelPhase } from '../programs/kegel';
import { buildPullSteps, COOLDOWN, countedReps, EXERCISES, type PullStep, setTarget, PROGRAMS, type StageExercise, WARMUP, type WarmupItem } from '../programs/pullup';

// Every cue the app can say, as lines (one clip each). Sessions must build
// their cues here, so `allLines` can list what needs a clip.

const v = vi.voice;

const dose = (e: StageExercise) => (e.hold ? `${e.hold} ${vi.pull.seconds}` : `${String(e.reps).replace('–', ' đến ')} ${vi.pull.reps}`);
const howTo = (e: StageExercise, lowBar: boolean) => {
  const x = EXERCISES[e.key];
  return lowBar && x.lowBar ? [x.cue, v.lowBar(x.lowBar)] : [x.cue];
};

export const pullCue = {
  /** A set is up; with `explain`, also how to do it. */
  set: (e: StageExercise, set: number, explain: boolean, lowBar: boolean) => [v.setNo(set), v.setOf(EXERCISES[e.key].name, dose(e)), ...(explain ? howTo(e, lowBar) : [])],
  prepare: (set: number) => [v.prepare(set)],
  rep: (r: number, of: number) => (r === of && r > 2 ? [v.numbers[r - 1], v.lastRep] : [v.numbers[r - 1]]),
  /** Start of a rest; explains the next exercise when it is a new one. */
  rest: (step: Extract<PullStep, { kind: 'rest' }>, isNew: boolean, lowBar: boolean) =>
    isNew ? [v.rest(step.seconds), v.next(EXERCISES[step.next.key].name, step.next.sets, dose(step.next)), ...howTo(step.next, lowBar)] : [v.rest(step.seconds)],
  tenLeft: (e: StageExercise) => [v.tenLeft, v.getReady(EXERCISES[e.key].name)],
  climb: (e: StageExercise) => [EXERCISES[e.key].parallel ? v.climbDip : v.climb],
  move: (m: WarmupItem) => [`${m.name}.`, m.cue],
};

/** What to say when a Kegel phase starts; nothing for the one-second flicks (the beeps carry the rhythm). */
export function kegelCue(phase: KegelPhase, next: KegelPhase | undefined, level: KegelLevel): string[] {
  const t = phase.type;
  if (t === 'flick' || t === 'flickRelax') return [];
  if (t === 'prep') return [`${vi.kegel.posture[level.posture]}.`, v.kegelPrep];
  if (t === 'break') return next?.part && next.part !== 'hold' ? [v.kegelPart[next.part]] : [];
  if (phase.rep === 1 && t in v.kegelFirst) return [v.kegelFirst[t as keyof typeof v.kegelFirst]];
  return [v.kegel[t]];
}

/** Every line that can be spoken, without repeats. */
export function allLines(): string[] {
  const out = new Set<string>([v.sample, v.hold, v.holdTenLeft, v.climb, v.climbDip, v.resume, v.half.side, v.half.direction, v.pullDone, v.stretched, v.kegelDone]);
  const add = (lines: string[]) => lines.forEach((l) => out.add(l));
  for (const m of [...WARMUP, ...COOLDOWN]) add(pullCue.move(m));
  for (const stage of Object.values(PROGRAMS).flat()) {
    const steps = buildPullSteps(stage);
    for (const s of steps) {
      if (s.kind === 'rest') {
        add(pullCue.rest(s, true, true));
        add(pullCue.tenLeft(s.next));
        continue;
      }
      const e = s.exercise;
      add(pullCue.set(e, s.set, true, true));
      add(pullCue.prepare(s.set));
      if (e.tempo) for (let r = 1; r <= setTarget(e); r++) out.add(v.lower(r));
      else if (!e.hold) for (let r = 1; r <= countedReps(e); r++) add(pullCue.rep(r, countedReps(e)));
    }
  }
  for (const level of KEGEL_LEVELS) {
    const phases = buildKegelPhases(level);
    phases.forEach((p, i) => add(kegelCue(p, phases[i + 1], level)));
  }
  return [...out];
}
