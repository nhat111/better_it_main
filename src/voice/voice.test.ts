import { describe, expect, it } from 'vitest';
import { buildKegelPhases, KEGEL_LEVELS } from '../programs/kegel';
import { buildPullSteps, COOLDOWN, EXERCISES, PROGRAMS, WARMUP } from '../programs/pullup';
import { vi } from '../i18n/vi';
import { clipKey, clipSeconds, cueSeconds } from './clips';
import { allLines, kegelCue, pullCue } from './lines';

describe.each(['female', 'male'] as const)('voice clips: %s', (voice) => {
  it('every spoken line has a clip (after a text change run `npm run tts`)', () => {
    expect(allLines().filter((l) => clipSeconds(l, voice) === undefined)).toEqual([]);
  });
  it('keeps the key of a text', () => {
    expect(clipKey('안녕하세요')).toHaveLength(14);
  });
  it('explains the next exercise before the "10 seconds left" cue', () => {
    for (const stage of Object.values(PROGRAMS).flat()) {
      const steps = buildPullSteps(stage);
      steps.forEach((s, i) => {
        if (s.kind !== 'rest') return;
        const isNew = steps[i + 1].exerciseIndex !== s.exerciseIndex;
        expect(cueSeconds(pullCue.rest(s, isNew, true), voice), EXERCISES[s.next.key].name).toBeLessThan(s.seconds - 10);
        expect(cueSeconds(pullCue.tenLeft(s.next), voice)).toBeLessThan(10);
      });
    }
  });
  it('explains each warm-up and stretch before its halfway cue', () => {
    for (const m of [...WARMUP, ...COOLDOWN]) expect(cueSeconds(pullCue.move(m), voice), m.name).toBeLessThan(m.half ? m.seconds / 2 : m.seconds);
    expect(cueSeconds([vi.voice.pullDone, ...pullCue.move(COOLDOWN[0])], voice)).toBeLessThan(COOLDOWN[0].seconds);
  });
  it('says each Kegel cue within its phase', () => {
    for (const level of KEGEL_LEVELS) {
      const phases = buildKegelPhases(level);
      phases.forEach((p, i) => {
        const cue = kegelCue(p, phases[i + 1], level);
        if (cue.length) expect(cueSeconds(cue, voice), cue.join(' ')).toBeLessThan(p.seconds + 0.35);
      });
    }
  });
  it('counts reps within their pace', () => {
    for (const e of Object.values(PROGRAMS).flat().flatMap((st) => st.exercises)) {
      const { pace } = EXERCISES[e.key];
      if (pace) for (let r = 1; r <= 10; r++) expect(cueSeconds(pullCue.rep(r, 10), voice)).toBeLessThan(pace);
      if (e.tempo) expect(cueSeconds([vi.voice.lower(1)], voice)).toBeLessThan(e.tempo);
    }
  });
});
