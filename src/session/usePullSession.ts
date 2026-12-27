import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { beep, sessionActive, TONE, vibrate } from '../lib/device';
import { speak } from '../lib/speech';
import { vi } from '../i18n/vi';
import { buildPullSteps, CLIMB_SECONDS, COOLDOWN, EXTRA_REST_SECONDS, HOLD_PREP_SECONDS, setTarget, spokenName, type Stage, type StageExercise, WARMUP } from '../programs/pullup';

/**
 * idle     – not started
 * warmup   – timed warm-up moves, one after the other
 * cooldown – timed stretches after the session was already counted
 * ready    – a set is up; waiting for the user (start a hold / finish reps)
 * preparing – short countdown to get into position before a hold
 * holding  – timed hold counting down
 * lowering – counted negative: lowering for `tempo` seconds
 * climbing – counted negative: stepping back up for the next rep
 * resting  – rest countdown between sets
 */
export type PullMode = 'idle' | 'warmup' | 'cooldown' | 'ready' | 'preparing' | 'holding' | 'lowering' | 'climbing' | 'resting';

/** Rests at least this long get a spoken "10 seconds left". */
const LONG_REST = 20;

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
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  const clear = () => window.clearInterval(timerRef.current);

  const countdown = useCallback((seconds: number, done: () => void, opts: { tickAll?: boolean; onTenLeft?: () => void } = {}) => {
    clear();
    endRef.current = performance.now() + seconds * 1000;
    let lastWhole = Math.ceil(seconds);
    setRemaining(seconds);
    timerRef.current = window.setInterval(() => {
      const left = Math.max(0, (endRef.current - performance.now()) / 1000);
      const whole = Math.ceil(left);
      if (whole !== lastWhole) {
        lastWhole = whole;
        if (whole > 0 && (opts.tickAll || whole <= 3)) beep(TONE.tick, 0.06);
        if (whole === 10) opts.onTenLeft?.();
      }
      setRemaining(left);
      if (left <= 0) {
        clear();
        done();
      }
    }, 100);
  }, []);

  const goToRef = useRef<(i: number) => void>(() => undefined);
  const goTo = useCallback(
    (i: number) => {
      if (i >= steps.length) {
        clear();
        sessionActive(false);
        setMode('idle');
        setIndex(0);
        beep(TONE.done, 0.3);
        vibrate([80, 60, 80]);
        speak(vi.pull.done);
        handlersRef.current.onComplete();
        return;
      }
      setIndex(i);
      handlersRef.current.onStep(i);
      const step = steps[i];
      if (step.kind === 'rest') {
        setMode('resting');
        speak(vi.voice.rest(step.seconds));
        countdown(step.seconds, () => {
          beep(TONE.squeeze);
          vibrate(60);
          goToRef.current(i + 1);
        }, { onTenLeft: step.seconds >= LONG_REST ? () => speak(vi.voice.tenLeft(spokenName(step.next))) : undefined });
      } else {
        setMode('ready');
        speak(vi.voice.set(step.set, spokenName(step.exercise), step.exercise.hold, step.exercise.reps));
        setRemaining(step.exercise.hold ?? 0);
      }
    },
    [steps, countdown],
  );
  useEffect(() => {
    goToRef.current = goTo;
  }, [goTo]);

  const warmToRef = useRef<(kind: 'warmup' | 'cooldown', i: number) => void>(() => undefined);
  const warmTo = useCallback(
    (kind: 'warmup' | 'cooldown', i: number) => {
      const list = kind === 'warmup' ? WARMUP : COOLDOWN;
      if (i >= list.length) {
        clear();
        if (kind === 'warmup') {
          goTo(0);
          return;
        }
        sessionActive(false);
        setMode('idle');
        beep(TONE.done, 0.3);
        speak(vi.pull.stretched);
        handlersRef.current.onStretched();
        return;
      }
      setMode(kind);
      setWarmIndex(i);
      speak(list[i].name);
      countdown(list[i].seconds, () => {
        beep(TONE.squeeze);
        vibrate(60);
        warmToRef.current(kind, i + 1);
      });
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
    else goTo(from);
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

  /** Ends the current set with its result and moves on. */
  const finishSet = useCallback((value: number) => {
    const step = steps[index];
    if (step.kind !== 'work') return;
    clear();
    handlersRef.current.onSet(step.exercise, step.set, value);
    goTo(index + 1);
  }, [steps, index, goTo]);

  /** Counts a set of negatives out loud: lower, step back up, repeat. */
  const countReps = useCallback(() => {
    const step = steps[index];
    if (mode !== 'ready' || step.kind !== 'work' || !step.exercise.tempo) return;
    const { tempo } = step.exercise;
    const reps = setTarget(step.exercise);
    const lower = (r: number) => {
      setRep(r);
      setMode('lowering');
      speak(vi.voice.lower(r));
      beep(TONE.squeeze);
      vibrate(40);
      countdown(tempo, () => {
        beep(TONE.done, 0.2);
        vibrate(80);
        if (r >= reps) finishSet(reps);
        else {
          setMode('climbing');
          speak(vi.pull.climbing);
          countdown(CLIMB_SECONDS, () => lower(r + 1));
        }
      }, { tickAll: true });
    };
    setMode('preparing');
    speak(vi.voice.prepare);
    countdown(HOLD_PREP_SECONDS, () => lower(1));
  }, [steps, index, mode, countdown, finishSet]);

  /** Main button while a set is up. */
  const primary = useCallback(() => {
    const step = steps[index];
    if (mode !== 'ready' || step.kind !== 'work') return;
    if (step.exercise.hold) {
      const hold = step.exercise.hold;
      setMode('preparing');
      speak(vi.voice.prepare);
      countdown(HOLD_PREP_SECONDS, () => {
        setMode('holding');
        speak(vi.voice.hold);
        beep(TONE.squeeze);
        vibrate(40);
        countdown(hold, () => {
          beep(TONE.done, 0.2);
          vibrate(80);
          finishSet(hold);
        });
      });
    } else {
      beep(TONE.relax);
      finishSet(setTarget(step.exercise));
    }
  }, [steps, index, mode, countdown, finishSet]);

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
    else if (mode === 'lowering') value = rep - 1;
    else if (mode === 'climbing') value = rep;
    else return;
    beep(TONE.relax);
    finishSet(value);
  }, [steps, index, mode, remaining, rep, finishSet]);

  const extendRest = useCallback(() => {
    if (mode !== 'resting') return;
    endRef.current += EXTRA_REST_SECONDS * 1000;
    setRemaining((r) => r + EXTRA_REST_SECONDS);
  }, [mode]);

  const stop = useCallback(() => {
    clear();
    sessionActive(false);
    setMode('idle');
    setIndex(0);
  }, []);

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
    primary,
    stretch,
    nextWarmup,
    skipWarmup,
    skipRest,
    countReps,
    endEarly,
    extendRest,
    stop,
  };
}
