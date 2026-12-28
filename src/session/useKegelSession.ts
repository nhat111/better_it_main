import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { beep, sessionActive, TONE, vibrate } from '../lib/device';
import { speak, stopSpeaking } from '../lib/speech';
import { vi } from '../i18n/vi';
import { buildKegelPhases, isSqueeze, phaseAt, type KegelLevel, type KegelPhaseType, type PhasePosition } from '../programs/kegel';

// Rising pitch while squeezing up the elevator, falling on the way down;
// soft low tones for breathing so the relaxation part stays calm.
const PHASE_TONE: Partial<Record<KegelPhaseType, number>> = {
  squeeze: TONE.squeeze, flick: TONE.squeeze,
  up1: 560, up2: 660, up3: 760, down2: 600, down1: 520,
  relax: TONE.relax, flickRelax: TONE.relax, release: TONE.relax, break: TONE.relax,
  breatheIn: 392, breatheOut: 330,
};

export type KegelStatus = 'idle' | 'running' | 'paused';

/**
 * Drives one guided Kegel session. Time is measured from performance.now(),
 * so a slow frame never stretches a phase; pausing shifts the start time.
 */
export function useKegelSession(level: KegelLevel, onComplete: () => void) {
  const phases = useMemo(() => buildKegelPhases(level), [level]);
  const [status, setStatus] = useState<KegelStatus>('idle');
  const [pos, setPos] = useState<PhasePosition | null>(null);
  const startRef = useRef(0);
  const pausedAtRef = useRef(0);
  const rafRef = useRef(0);
  const lastIndexRef = useRef(-1);
  const completeRef = useRef(onComplete);
  useEffect(() => {
    completeRef.current = onComplete;
  }, [onComplete]);

  const cleanup = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    sessionActive(false);
  }, []);

  const frameRef = useRef<(now: number) => void>(() => undefined);
  const frame = useCallback(
    (now: number) => {
      const p = phaseAt(phases, (now - startRef.current) / 1000);
      if (!p) {
        cleanup();
        setStatus('idle');
        setPos(null);
        beep(TONE.done, 0.3);
        vibrate([80, 60, 80]);
        speak(vi.kegel.done);
        completeRef.current();
        return;
      }
      if (p.index !== lastIndexRef.current) {
        lastIndexRef.current = p.index;
        const t = phases[p.index].type;
        const tone = PHASE_TONE[t];
        if (tone) beep(tone);
        // One-second flicks are too fast to say; the beeps carry the rhythm.
        const next = phases[p.index + 1]?.part;
        const first = phases[p.index].rep === 1 && t in vi.voice.kegelFirst;
        if (t === 'prep') speak(vi.voice.kegelPrep(vi.kegel.posture[level.posture]));
        else if (t === 'break' && next) speak(`${vi.voice.nextPart(vi.kegel.partNames[next])}. ${vi.voice.kegelPart[next]}`);
        else if (first) speak(vi.voice.kegelFirst[t as keyof typeof vi.voice.kegelFirst]);
        else if (t !== 'flick' && t !== 'flickRelax') speak(vi.kegel.phase[t]);
        if (isSqueeze(t)) vibrate(40);
      }
      setPos(p);
      rafRef.current = requestAnimationFrame((t) => frameRef.current(t));
    },
    [phases, level, cleanup],
  );
  useEffect(() => {
    frameRef.current = frame;
  }, [frame]);

  const start = useCallback(() => {
    lastIndexRef.current = -1;
    startRef.current = performance.now();
    setStatus('running');
    sessionActive(true);
    rafRef.current = requestAnimationFrame(frame);
  }, [frame]);

  const pause = useCallback(() => {
    pausedAtRef.current = performance.now();
    cancelAnimationFrame(rafRef.current);
    stopSpeaking();
    setStatus('paused');
  }, []);

  const resume = useCallback(() => {
    startRef.current += performance.now() - pausedAtRef.current;
    setStatus('running');
    rafRef.current = requestAnimationFrame(frame);
  }, [frame]);

  const stop = useCallback(() => {
    cleanup();
    setStatus('idle');
    setPos(null);
  }, [cleanup]);

  // Animation frames stop while the page is hidden but the clock does not, so
  // without this a locked phone would come back to a "finished" session.
  useEffect(() => {
    if (status !== 'running') return;
    const onHide = () => {
      if (document.visibilityState === 'hidden') pause();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [status, pause]);

  useEffect(() => cleanup, [cleanup]);

  return { phases, status, pos, phase: pos ? phases[pos.index] : null, start, pause, resume, stop };
}
