import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { beep, sessionActive, TONE, vibrate } from '../lib/device';
import { speak, stopSpeaking, voiceOn } from '../lib/speech';
import { vi } from '../i18n/vi';
import { getProgress } from '../storage/progress';
import { buildPullSteps, CLIMB_SECONDS, COOLDOWN, countedReps, EXERCISES, EXTRA_REST_SECONDS, HOLD_PREP_SECONDS, setTarget, speechSeconds, spokenName, type Stage, type StageExercise, WARMUP } from '../programs/pullup';

/**
 * idle     – not started
 * warmup   – timed warm-up moves, one after the other
 * cooldown – timed stretches after the session was already counted
 * ready    – a set is up; waiting for the user, or in hands-free mode for its instructions to be read
 * preparing – short countdown to get into position before a set
 * counting – reps counted by the app at a steady pace
 * holding  – timed hold counting down
 * lowering – counted negative: lowering for `tempo` seconds
 * climbing – counted negative: stepping back up for the next rep
 * resting  – rest countdown between sets
 */
export type PullMode = 'idle' | 'warmup' | 'cooldown' | 'ready' | 'preparing' | 'holding' | 'counting' | 'lowering' | 'climbing' | 'resting';

/** Rests and holds at least this long get a spoken "10 seconds left". */
const LONG_COUNT = 20;
/** Hands-free without a voice: time to read the first instructions on screen. */
const READ_SECONDS = 12;

const spokenDose = (e: StageExercise) => (e.hold ? `${e.hold} ${vi.pull.seconds}` : `${e.reps} ${vi.pull.reps}`);
const spokenCue = (e: StageExercise) => {
  const { cue, lowBar } = EXERCISES[e.key];
  return getProgress().pull.lowBar && lowBar ? `${cue} ${vi.pull.lowBar}, ${lowBar}` : cue;
};

interface Handlers {
  onComplete: () => void;
  /** All stretches done or skipped through. */
  onStretched: () => void;
  /** Each step index reached, so the session can be resumed. */
  onStep: (index: number) => void;
  /** A set ended with this many reps or seconds. */
  onSet: (exercise: StageExercise, set: number, value: number) => void;
}

export function usePullSession(stage: Stage, handlers: Handlers) {
  const steps = useMemo(() => buildPullSteps(stage), [stage]);
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<PullMode>('idle');
  const [warmIndex, setWarmIndex] = useState(0);
  const [rep, setRep] = useState(1);
  const [remaining, setRemaining] = useState(0);
  const timerRef = useRef(0);
  const endRef = useRef(0);
  /** The running countdown, kept while paused. */
  const tickRef = useRef<(() => void) | null>(null);
  const pausedAtRef = useRef(0);
  const [paused, setPaused] = useState(false);
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  const clear = () => {
    window.clearInterval(timerRef.current);
    tickRef.current = null;
  };

  const countdown = useCallback((seconds: number, done: () => void, opts: { tickAll?: boolean; quiet?: boolean; at?: { left: number; run: () => void } } = {}) => {
    clear();
    endRef.current = performance.now() + seconds * 1000;
    let lastWhole = Math.ceil(seconds);
    setRemaining(seconds);
    const tick = () => {
      const left = Math.max(0, (endRef.current - performance.now()) / 1000);
      const whole = Math.ceil(left);
      if (whole !== lastWhole) {
        lastWhole = whole;
        if (!opts.quiet && whole > 0 && (opts.tickAll || whole <= 3)) beep(TONE.tick, 0.06);
        if (whole === opts.at?.left) opts.at.run();
      }
      setRemaining(left);
      if (left <= 0) {
        clear();
        done();
      }
    };
    tickRef.current = tick;
    timerRef.current = window.setInterval(tick, 100);
  }, []);

  const pause = useCallback(() => {
    if (!tickRef.current) return;
    window.clearInterval(timerRef.current);
    pausedAtRef.current = performance.now();
    stopSpeaking();
    setPaused(true);
  }, []);

  const resume = useCallback(() => {
    if (!tickRef.current) return;
    endRef.current += performance.now() - pausedAtRef.current;
    timerRef.current = window.setInterval(tickRef.current, 100);
    speak(vi.voice.resume);
    setPaused(false);
  }, []);

  const goToRef = useRef<(i: number, intro?: boolean) => void>(() => undefined);

  /** Ends set `i` with its result and moves on. */
  const finishSet = useCallback((i: number, value: number) => {
    const step = steps[i];
    if (step.kind !== 'work') return;
    clear();
    handlersRef.current.onSet(step.exercise, step.set, value);
    goToRef.current(i + 1);
  }, [steps]);

  /** Counts set `i` down or out loud after a few seconds to get into position. */
  const startSet = useCallback((i: number) => {
    const step = steps[i];
    if (step.kind !== 'work') return;
    const { exercise } = step;
    const end = (value: number) => {
      beep(TONE.done, 0.2);
      vibrate(80);
      finishSet(i, value);
    };
    const go = () => {
      beep(TONE.squeeze);
      vibrate(40);
    };
    const { hold, tempo } = exercise;

    const holdOn = (seconds: number) => {
      setMode('holding');
      speak(vi.voice.hold);
      go();
      countdown(seconds, () => end(seconds), { at: seconds >= LONG_COUNT ? { left: 10, run: () => speak(vi.voice.holdTenLeft) } : undefined });
    };
    const lower = (r: number, seconds: number) => {
      setRep(r);
      setMode('lowering');
      speak(vi.voice.lower(r));
      go();
      countdown(seconds, () => {
        if (r >= setTarget(exercise)) {
          end(r);
          return;
        }
        beep(TONE.done, 0.2);
        vibrate(80);
        setMode('climbing');
        speak(vi.pull.climbing);
        countdown(CLIMB_SECONDS, () => lower(r + 1, seconds));
      }, { tickAll: true });
    };
    const count = (r: number) => {
      const reps = countedReps(exercise);
      setRep(r);
      setMode('counting');
      speak(r === reps && r > 2 ? vi.voice.lastRep(r) : String(r));
      go();
      countdown(EXERCISES[exercise.key].pace ?? 4, () => {
        if (r >= reps) end(setTarget(exercise));
        else count(r + 1);
      }, { quiet: true });
    };

    setMode('preparing');
    speak(vi.voice.prepareSet(step.set));
    countdown(HOLD_PREP_SECONDS, () => {
      if (hold) holdOn(hold);
      else if (tempo) lower(1, tempo);
      else count(1);
    });
  }, [steps, countdown, finishSet]);

  const warmToRef = useRef<(kind: 'warmup' | 'cooldown', i: number, before?: string) => void>(() => undefined);

  /** `intro`: nothing was explained during a rest before this set, so read it out first. */
  const goTo = useCallback(
    (i: number, intro = false) => {
      const { handsFree } = getProgress().prefs;
      if (i >= steps.length) {
        clear();
        setIndex(0);
        beep(TONE.done, 0.3);
        vibrate([80, 60, 80]);
        handlersRef.current.onComplete();
        if (handsFree) {
          warmToRef.current('cooldown', 0, vi.pull.done);
          return;
        }
        sessionActive(false);
        setMode('idle');
        speak(vi.pull.done);
        return;
      }
      setIndex(i);
      handlersRef.current.onStep(i);
      const step = steps[i];
      if (step.kind === 'rest') {
        setMode('resting');
        const name = spokenName(step.next);
        const isNew = steps[i + 1]?.exerciseIndex !== step.exerciseIndex;
        speak(isNew ? vi.voice.nextExercise(step.seconds, name, step.next.sets, spokenDose(step.next), spokenCue(step.next)) : vi.voice.rest(step.seconds));
        countdown(step.seconds, () => {
          beep(TONE.squeeze);
          vibrate(60);
          goToRef.current(i + 1);
        }, { at: step.seconds >= LONG_COUNT ? { left: 10, run: () => speak(vi.voice.tenLeft(name)) } : undefined });
        return;
      }
      if (handsFree && !intro) {
        startSet(i);
        return;
      }
      setMode('ready');
      const text = vi.voice.set(step.set, spokenName(step.exercise), step.exercise.hold, step.exercise.reps) + (intro ? `. ${spokenCue(step.exercise)}` : '');
      speak(text);
      if (handsFree) countdown(voiceOn() ? speechSeconds(text) + 2 : READ_SECONDS, () => startSet(i));
      else setRemaining(step.exercise.hold ?? 0);
    },
    [steps, countdown, startSet],
  );
  useEffect(() => {
    goToRef.current = goTo;
  }, [goTo]);

  const warmTo = useCallback(
    (kind: 'warmup' | 'cooldown', i: number, before = '') => {
      const list = kind === 'warmup' ? WARMUP : COOLDOWN;
      if (i >= list.length) {
        clear();
        if (kind === 'warmup') {
          goTo(0, true);
          return;
        }
        sessionActive(false);
        setMode('idle');
        beep(TONE.done, 0.3);
        speak(vi.pull.stretched);
        handlersRef.current.onStretched();
        return;
      }
      const { name, cue, seconds, half } = list[i];
      setMode(kind);
      setWarmIndex(i);
      speak(`${before} ${name}. ${cue}`.trim());
      countdown(seconds, () => {
        beep(TONE.squeeze);
        vibrate(60);
        warmToRef.current(kind, i + 1);
      }, { at: half && { left: seconds / 2, run: () => { beep(TONE.squeeze); speak(vi.voice.half[half]); } } });
    },
    [countdown, goTo],
  );
  useEffect(() => {
    warmToRef.current = warmTo;
  }, [warmTo]);

  /** Starts with the warm-up, or continues at step `from` without it. */
  const begin = useCallback((from: number | null = null) => {
    sessionActive(true);
    if (from === null) warmTo('warmup', 0);
    else goTo(from, true);
  }, [goTo, warmTo]);

  const stretch = useCallback(() => {
    sessionActive(true);
    warmTo('cooldown', 0);
  }, [warmTo]);

  const nextWarmup = useCallback(() => {
    if (mode === 'warmup' || mode === 'cooldown') warmTo(mode, warmIndex + 1);
  }, [mode, warmIndex, warmTo]);

  const skipWarmup = useCallback(() => {
    if (mode === 'warmup') warmTo('warmup', WARMUP.length);
  }, [mode, warmTo]);

  /** Start the set that is up now: a hold, or reps counted by the app. */
  const start = useCallback(() => {
    if (mode === 'ready') startSet(index);
  }, [mode, index, startSet]);

  /** The user did the reps at their own pace. */
  const setDone = useCallback(() => {
    const step = steps[index];
    if (mode !== 'ready' || step.kind !== 'work') return;
    beep(TONE.relax);
    finishSet(index, setTarget(step.exercise));
  }, [steps, index, mode, finishSet]);

  const skipRest = useCallback(() => {
    if (mode !== 'resting') return;
    clear();
    goTo(index + 1);
  }, [mode, index, goTo]);

  /** Could not finish a hold or counted set: keep what was done and go on to the rest. */
  const endEarly = useCallback(() => {
    const step = steps[index];
    if (step.kind !== 'work') return;
    let value: number;
    if (mode === 'holding') value = Math.floor((step.exercise.hold ?? 0) - remaining);
    else if (mode === 'lowering' || mode === 'counting') value = rep - 1;
    else if (mode === 'climbing') value = rep;
    else return;
    beep(TONE.relax);
    finishSet(index, value);
  }, [steps, index, mode, remaining, rep, finishSet]);

  const extendRest = useCallback(() => {
    if (mode !== 'resting') return;
    endRef.current += EXTRA_REST_SECONDS * 1000;
    setRemaining((r) => r + EXTRA_REST_SECONDS);
  }, [mode]);

  const stop = useCallback(() => {
    clear();
    setPaused(false);
    sessionActive(false);
    setMode('idle');
    setIndex(0);
  }, []);

  // Nobody is following a set on a hidden page, so it waits; a rest keeps running.
  useEffect(() => {
    if (mode === 'idle' || mode === 'resting' || paused) return;
    const onHide = () => {
      if (document.visibilityState === 'hidden') pause();
    };
    onHide();
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [mode, paused, pause]);

  useEffect(() => () => {
    clear();
    sessionActive(false);
  }, []);

  const timed = mode === 'warmup' ? WARMUP : mode === 'cooldown' ? COOLDOWN : null;
  const workTotal = steps.filter((s) => s.kind === 'work').length;
  const workDone = steps.slice(0, index).filter((s) => s.kind === 'work').length;

  return {
    steps,
    step: mode === 'idle' || timed ? null : steps[index],
    index,
    rep,
    /** The warm-up or cool-down move being timed. */
    timed: timed ? { ...timed[warmIndex], index: warmIndex, total: timed.length } : null,
    mode,
    remaining,
    progress: mode === 'cooldown' ? 1 : mode === 'idle' || mode === 'warmup' ? 0 : workDone / workTotal,
    begin,
    paused,
    pause,
    resume,
    start,
    setDone,
    stretch,
    nextWarmup,
    skipWarmup,
    skipRest,
    endEarly,
    extendRest,
    stop,
  };
}
