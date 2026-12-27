import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { beep, sessionActive, TONE, vibrate } from '../lib/device';
import { buildPullSteps, EXTRA_REST_SECONDS, HOLD_PREP_SECONDS, type Stage } from '../programs/pullup';

/**
 * idle     – not started
 * ready    – a set is up; waiting for the user (start a hold / finish reps)
 * preparing – short countdown to get into position before a hold
 * holding  – timed hold counting down
 * resting  – rest countdown between sets
 */
export type PullMode = 'idle' | 'ready' | 'preparing' | 'holding' | 'resting';

/** `onStep` is called with each step index reached, so progress can be saved. */
export function usePullSession(stage: Stage, onComplete: () => void, onStep: (index: number) => void) {
  const steps = useMemo(() => buildPullSteps(stage), [stage]);
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<PullMode>('idle');
  const [remaining, setRemaining] = useState(0);
  const timerRef = useRef(0);
  const endRef = useRef(0);
  const completeRef = useRef(onComplete);
  const stepRef = useRef(onStep);
  useEffect(() => {
    completeRef.current = onComplete;
    stepRef.current = onStep;
  }, [onComplete, onStep]);

  const clear = () => window.clearInterval(timerRef.current);

  const countdown = useCallback((seconds: number, done: () => void) => {
    clear();
    endRef.current = performance.now() + seconds * 1000;
    let lastWhole = Math.ceil(seconds);
    setRemaining(seconds);
    timerRef.current = window.setInterval(() => {
      const left = Math.max(0, (endRef.current - performance.now()) / 1000);
      const whole = Math.ceil(left);
      if (whole !== lastWhole) {
        lastWhole = whole;
        if (whole > 0 && whole <= 3) beep(TONE.tick, 0.06);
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
        completeRef.current();
        return;
      }
      setIndex(i);
      stepRef.current(i);
      const step = steps[i];
      if (step.kind === 'rest') {
        setMode('resting');
        countdown(step.seconds, () => {
          beep(TONE.squeeze);
          vibrate(60);
          goToRef.current(i + 1);
        });
      } else {
        setMode('ready');
        setRemaining(step.exercise.hold ?? 0);
      }
    },
    [steps, countdown],
  );
  useEffect(() => {
    goToRef.current = goTo;
  }, [goTo]);

  const begin = useCallback((from = 0) => {
    sessionActive(true);
    goTo(from);
  }, [goTo]);

  /** Main button while a set is up. */
  const primary = useCallback(() => {
    const step = steps[index];
    if (mode !== 'ready' || step.kind !== 'work') return;
    if (step.exercise.hold) {
      const hold = step.exercise.hold;
      setMode('preparing');
      countdown(HOLD_PREP_SECONDS, () => {
        setMode('holding');
        beep(TONE.squeeze);
        vibrate(40);
        countdown(hold, () => {
          beep(TONE.done, 0.2);
          vibrate(80);
          goTo(index + 1);
        });
      });
    } else {
      beep(TONE.relax);
      goTo(index + 1);
    }
  }, [steps, index, mode, countdown, goTo]);

  const skipRest = useCallback(() => {
    if (mode !== 'resting') return;
    clear();
    goTo(index + 1);
  }, [mode, index, goTo]);

  /** Could not hold for the full time: end this set and go on to the rest. */
  const endHold = useCallback(() => {
    if (mode !== 'holding') return;
    clear();
    beep(TONE.relax);
    goTo(index + 1);
  }, [mode, index, goTo]);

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

  const workTotal = steps.filter((s) => s.kind === 'work').length;
  const workDone = steps.slice(0, index).filter((s) => s.kind === 'work').length;

  return {
    steps,
    step: mode === 'idle' ? null : steps[index],
    mode,
    remaining,
    progress: mode === 'idle' ? 0 : workDone / workTotal,
    begin,
    primary,
    skipRest,
    endHold,
    extendRest,
    stop,
  };
}
