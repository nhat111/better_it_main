import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { LastSetStepper } from '../components/LastSetStepper';
import { ExerciseDemo } from '../components/ExerciseDemo';
import { MuscleChips } from '../components/MuscleChips';
import { MuscleMap } from '../components/MuscleMap';
import { EXERCISE_MUSCLES } from '../programs/muscles';
import { Icon } from '../components/Icon';
import { Guide } from '../components/Guide';
import { PlacementCheck } from '../components/PlacementCheck';
import { Roadmap } from '../components/Roadmap';
import { SwitchNotice } from '../components/SwitchNotice';
import { AudioToggles } from '../components/AudioToggles';
import { DIP_GUIDE, PULL_GUIDE } from '../content/guides';
import { vi } from '../i18n/vi';
import { dayKey, shortDate } from '../lib/date';
import { useToday } from '../lib/useToday';
import { EXERCISES, EXTRA_REST_SECONDS, formatDose, formatRest, PULL_SESSIONS_TO_STAGE_UP, readyForNextStage, setsLeft, setTarget, stageMinutes, countedReps, type ProgramKey, PROGRAMS, type StageExercise } from '../programs/pullup';
import { usePullSession } from '../session/usePullSession';
import { completePull, getProgress, previousResult, recordSet, resumeIndex, savePullDraft, setProgress, setPullStage, update, useProgress } from '../storage/progress';

const doseText = (e: StageExercise) => (e.hold ? `${e.hold} ${vi.pull.seconds}` : `${e.reps} ${vi.pull.reps}`);

/** The trainer page of a bar program: pull-ups or parallel-bar dips. */
export function PullPage({ program }: { program: ProgramKey }) {
  const navigate = useNavigate();
  const stages = PROGRAMS[program];
  const isDip = program === 'dip';
  const progress = useProgress();
  const { pull, prefs } = progress;
  const plan = progress[program];
  const today = dayKey(useToday());
  const resumeAt = resumeIndex(progress, today, program);
  const [viewing, setViewing] = useState<number | null>(null);
  const viewIdx = viewing ?? plan.stage;
  const previewing = viewIdx !== plan.stage;
  const stage = stages[plan.stage];
  const shown = stages[viewIdx];
  const [result, setResult] = useState<'done' | 'stretched' | 'stopped' | null>(null);
  /** Step whose easier version is shown. */
  const [easierAt, setEasierAt] = useState<number | null>(null);
  const [preview, setPreview] = useState<number | null>(null);

  const saveSet = (e: StageExercise, set: number, value: number) => update((p) => recordSet(p, dayKey(new Date()), e.key, set, value));
  const s = usePullSession(stage, {
    onComplete: () => {
      const { next } = completePull(getProgress(), dayKey(new Date()), program);
      setProgress(next);
      setResult('done');
    },
    onStretched: () => setResult('stretched'),
    onStep: (index) => update((p) => savePullDraft(p, dayKey(new Date()), index, program)),
    onSet: saveSet,
  });

  const extraToday = (plan.log[today] ?? 0) > 1;
  const begin = (from: number | null) => {
    setResult(null);
    setPreview(null);
    setEasierAt(null);
    s.begin(from);
  };

  const active = s.mode !== 'idle';
  useEffect(() => {
    document.querySelector('.content')?.scrollTo(0, 0);
  }, [active]);
  const goToStage = (i: number) => {
    update((p) => setPullStage(p, i, program));
    setResult(null);
    setViewing(null);
    setPreview(null);
  };
  const view = (i: number) => {
    setViewing(i === plan.stage ? null : i);
    setPreview(null);
  };
  const isNew = !isDip && !pull.placed && plan.stage === 0 && Object.keys(plan.log).length === 0;
  const ready = readyForNextStage(plan.stage, plan.sessionsAtStage, program);
  const last = plan.stage === stages.length - 1;
  const step = s.step;
  // While resting after a set of reps, the count can be corrected.
  const before = step?.kind === 'rest' ? s.steps[s.index - 1] : undefined;
  const lastSet = before?.kind === 'work' && !before.exercise.hold ? before : null;
  const lastValue = lastSet ? (pull.results[lastSet.exercise.key]?.at(-1)?.sets[lastSet.set - 1] ?? setTarget(lastSet.exercise)) : 0;
  const previous = step?.kind === 'work' ? previousResult(progress, step.exercise.key, today) : null;
  const counting = s.mode === 'counting' || s.mode === 'lowering' || s.mode === 'climbing';

  const tempoText = isDip ? vi.dip : vi.pull;

  let eyebrow = '';
  let title = '';
  let big = '';
  let unit = '';
  let cue: React.ReactNode = null;
  if (s.timed) {
    eyebrow = (s.mode === 'cooldown' ? vi.pull.cooldownLabel : vi.pull.warmupLabel)(s.timed.index + 1, s.timed.total);
    title = s.timed.name;
    big = String(Math.ceil(s.remaining));
    unit = vi.pull.seconds;
    cue = s.timed.cue;
  } else if (step?.kind === 'rest') {
    eyebrow = vi.pull.restLabel;
    title = vi.pull.rest;
    big = String(Math.ceil(s.remaining));
    unit = vi.pull.seconds;
    cue = vi.pull.restCue(EXERCISES[step.next.key].name, doseText(step.next));
  } else if (step?.kind === 'work') {
    const e = step.exercise;
    eyebrow = EXERCISES[e.key].core ? vi.pull.coreSetLabel(step.set, e.sets) : vi.pull.setLabel(step.exerciseIndex + 1, step.set, e.sets);
    title = EXERCISES[e.key].name;
    if (e.hold) {
      big = String(Math.ceil(s.remaining));
      unit = vi.pull.seconds;
    } else {
      big = String(e.reps);
      unit = e.tempo ? vi.pull.repsTempo(e.tempo) : vi.pull.reps;
    }
    if (s.mode === 'preparing') {
      eyebrow = vi.pull.prepLabel;
      big = String(Math.ceil(s.remaining));
      unit = vi.pull.seconds;
    }
    if (s.mode === 'counting') {
      big = String(s.rep);
      unit = vi.pull.ofReps(countedReps(e));
    } else if (counting) {
      eyebrow = s.mode === 'lowering' ? vi.pull.lowering : tempoText.climbing;
      big = String(Math.ceil(s.remaining));
      unit = vi.pull.repOf(s.rep, setTarget(e));
    }
    cue = s.mode === 'lowering' ? tempoText.lowerCue : s.mode === 'climbing' ? tempoText.climbCue : s.mode === 'holding' ? vi.pull.holdCue : s.mode === 'counting' ? vi.pull.countCue : easierAt === s.index ? <><strong>{vi.pull.easier}:</strong> {EXERCISES[e.key].easier}</> : <>{EXERCISES[e.key].cue}{pull.lowBar && EXERCISES[e.key].lowBar && <> <strong>{vi.pull.lowBar}:</strong> {EXERCISES[e.key].lowBar}</>}</>;
  }

  if (s.paused) cue = vi.kegel.paused;

  if (active) {
    return (
      <div className="page">
        <section className={`card trainer ${s.mode === 'resting' ? 'resting' : 'working'}`}>
          <div className="progress" aria-hidden="true">
            <i style={{ width: `${s.progress * 100}%` }} />
          </div>
          <div className="eyebrow">{eyebrow}</div>
          <div className="runner-title">{title}</div>
          <div className={`runner-row${step ? '' : ' runner-row-idle'}`}>
            {step && (
              <ExerciseDemo
                key={step.kind === 'rest' ? `next-${step.next.key}` : step.exercise.key}
                exercise={step.kind === 'rest' ? step.next.key : step.exercise.key}
                name={EXERCISES[step.kind === 'rest' ? step.next.key : step.exercise.key].name}
                lowBar={pull.lowBar}
              />
            )}
            <div className="runner-count">
              <div className="big">{big}</div>
              <div className="muted small">{unit}</div>
              {s.mode === 'ready' && previous && <div className="small last-time">{vi.pull.lastTime(previous.sets)}</div>}
              {lastSet && <LastSetStepper value={lastValue} onChange={(v) => saveSet(lastSet.exercise, lastSet.set, v)} />}
              {s.mode === 'ready' && (
                <button type="button" className="link-btn small easier-btn" aria-pressed={easierAt === s.index} onClick={() => setEasierAt(easierAt === s.index ? null : s.index)}>
                  {easierAt === s.index ? vi.pull.showCue : vi.pull.tooHard}
                </button>
              )}
            </div>
          </div>
          <div className="actions">
            {s.paused ? (
              <button className="btn" onClick={s.resume}>{vi.common.resume}</button>
            ) : (
              <>
                {(prefs.handsFree || s.mode !== 'ready') && <button className="btn" onClick={s.pause}>{vi.common.pause}</button>}
                {s.timed && <button className="btn ghost" onClick={s.nextWarmup}>{vi.pull.nextWarmup}</button>}
                {s.mode === 'warmup' && <button className="btn ghost" onClick={s.skipWarmup}>{vi.pull.skipWarmup}</button>}
                {s.mode === 'ready' && step?.kind === 'work' && (
                  <>
                    <button className={prefs.handsFree ? 'btn ghost' : 'btn'} onClick={s.start}>{step.exercise.hold ? vi.pull.startHold : vi.pull.countForMe}</button>
                    {!step.exercise.hold && !prefs.handsFree && <button className="btn ghost" onClick={s.setDone}>{vi.pull.setDone}</button>}
                  </>
                )}
                {(s.mode === 'holding' || counting) && <button className="btn ghost" onClick={s.endEarly}>{counting ? vi.pull.endCount : vi.pull.endHold}</button>}
                {s.mode === 'resting' && <button className="btn ghost" onClick={s.extendRest} aria-label={vi.pull.moreRestLabel(EXTRA_REST_SECONDS)}>{vi.pull.moreRest(EXTRA_REST_SECONDS)}</button>}
                {s.mode === 'resting' && <button className="btn ghost" onClick={s.skipRest}>{vi.pull.skipRest}</button>}
              </>
            )}
            {/* While a timer runs, ending the session is behind Pause. */}
            {(s.paused || (s.mode === 'ready' && !prefs.handsFree)) && (
              <button className="btn ghost" onClick={() => { s.stop(); setResult(s.mode === 'cooldown' ? 'stretched' : 'stopped'); }}>{vi.common.stop}</button>
            )}
          </div>
          <p className="cue" aria-live="polite">{cue}</p>
        </section>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="segmented bar-switch" role="group" aria-label={vi.nav.bars}>
        <button type="button" aria-pressed={!isDip} onClick={() => navigate('/xa-don', { replace: true })}>{vi.nav.pull}</button>
        <button type="button" aria-pressed={isDip} onClick={() => navigate('/xa-kep', { replace: true })}>{vi.nav.dip}</button>
      </div>
      {isNew && (
        <PlacementCheck onPick={goToStage} onSkip={() => update((p) => ({ ...p, pull: { ...p.pull, placed: true } }))} />
      )}
      <header className="plan-head">
        <div>
          <h1 className="h1">{shown.name}</h1>
          <p className="muted">{shown.weeks} · {vi.home.minutes(stageMinutes(shown))}</p>
        </div>
        <span className={`chip ${previewing ? 'muted-chip' : 'warm'}`}>
          {previewing ? vi.roadmap.preview : last || ready ? vi.roadmap.sessionsMax(plan.sessionsAtStage, vi.roadmap.units.session) : vi.roadmap.sessions(plan.sessionsAtStage, PULL_SESSIONS_TO_STAGE_UP, vi.roadmap.units.session)}
        </span>
      </header>
      <Roadmap
        label={isDip ? vi.dip.roadmapLabel : vi.roadmap.pullLabel}
        items={stages.map((st) => st.name)}
        current={plan.stage}
        viewing={viewIdx}
        onView={view}
        done={plan.sessionsAtStage}
        need={PULL_SESSIONS_TO_STAGE_UP}
        unit={vi.roadmap.units.session}
      />

      {!previewing && ready && (
        <section className="card">
          <h2 className="h2">{vi.pull.readyTitle(plan.stage + 2)}</h2>
          <p className="small">{vi.pull.readyHelp}</p>
          <ul className="goals">{stage.goals?.map((g) => <li key={g}><Icon name="check" size={18} />{g}</li>)}</ul>
          <button type="button" className="btn" onClick={() => goToStage(plan.stage + 1)}>{vi.pull.readyYes(plan.stage + 2)}</button>
          <p className="muted small">{vi.pull.readyNo}</p>
        </section>
      )}

      <section className="card">
        {previewing ? (
          <SwitchNotice what={vi.roadmap.stageName(viewIdx + 1)} done={plan.sessionsAtStage} unit={vi.roadmap.units.session} onSwitch={() => goToStage(viewIdx)} onBack={() => view(plan.stage)} />
        ) : (
          <div className="stack-xs center-text">
            <div role="status" className="status">
              {(result === 'done' || result === 'stretched') && <><strong className="good h2">{result === 'done' ? vi.pull.done : vi.pull.stretched}</strong><p className="muted small">{vi.pull.doneCue}{extraToday && ` ${vi.pull.notCounted}`}</p></>}
              {result === 'stopped' && resumeAt === null && <p className="muted small">{vi.common.stopped}</p>}
              {resumeAt !== null && <p className="muted small">{vi.pull.resumeCue(setsLeft(stage, resumeAt))}</p>}
            </div>
            {result === 'done' ? (
              <button type="button" className="btn btn-lg" onClick={s.stretch}><Icon name="play" />{vi.pull.stretch}</button>
            ) : (
              <button type="button" className="btn btn-lg" onClick={() => begin(resumeAt)}>
                <Icon name="play" />{resumeAt !== null ? vi.pull.resume : vi.pull.begin}
              </button>
            )}
            {resumeAt !== null && <button type="button" className="link-btn" onClick={() => begin(null)}>{vi.pull.restart}</button>}
            <p className="muted small">{(isDip ? vi.dip : vi.pull).kit.join(' · ')}</p>
          </div>
        )}
        {!previewing && <AudioToggles />}
        {!isDip && (
          <div className="row-between">
            <span>{vi.pull.myBar}</span>
            <div className="segmented" role="group" aria-label={vi.pull.myBar}>
              {[false, true].map((low) => (
                <button key={String(low)} type="button" aria-pressed={pull.lowBar === low} onClick={() => update((p) => ({ ...p, pull: { ...p.pull, lowBar: low } }))}>
                  {low ? vi.pull.barLow : vi.pull.barHigh}
                </button>
              ))}
            </div>
          </div>
        )}
        <ol className="exlist">
          {shown.exercises.map((e, i) => (
            <li key={`${viewIdx}-${e.key}-${i}`}>
              <button type="button" className="exrow" aria-expanded={preview === i} onClick={() => setPreview(preview === i ? null : i)}>
                <span className={`exthumb${EXERCISES[e.key].core ? ' exthumb-core' : ''}`}><ExerciseDemo exercise={e.key} name="" size="thumb" /></span>
                <span className="exname">{EXERCISES[e.key].name}</span>
                <span className="exdose">{formatDose(e)}</span>
                <Icon name="chevron" size={18} />
              </button>
              {preview === i && (
                <div className="expreview">
                  <ExerciseDemo exercise={e.key} name={EXERCISES[e.key].name} lowBar={pull.lowBar} size="sm" />
                  <MuscleMap targets={EXERCISE_MUSCLES[e.key]} label={vi.muscles.mapLabel(EXERCISES[e.key].name)} />
                  <div className="expfull">
                    <MuscleChips targets={EXERCISE_MUSCLES[e.key]} />
                  </div>
                  <p className="small expcue"><strong>{e.tempo ? `${vi.pull.tempo(e.tempo)} · ` : ''}{e.rest ? vi.pull.restBetween(formatRest(e.rest)) : vi.pull.lastHold}</strong></p>
                  <p className="muted small expcue">{EXERCISES[e.key].cue}</p>
                  {pull.results[e.key] && <p className="small expcue"><strong>{vi.pull.latest(shortDate(pull.results[e.key]!.at(-1)!.date))}:</strong> {vi.pull.setList(pull.results[e.key]!.at(-1)!.sets)} {e.hold ? vi.pull.seconds : vi.pull.reps}</p>}
                  {pull.lowBar && EXERCISES[e.key].lowBar && <p className="small expcue"><strong>{vi.pull.lowBar}:</strong> {EXERCISES[e.key].lowBar}</p>}
                  <p className="small expcue"><strong>{vi.pull.mistake}:</strong> {EXERCISES[e.key].mistake}</p>
                  <p className="small expcue"><strong>{vi.pull.easier}:</strong> {EXERCISES[e.key].easier}</p>
                </div>
              )}
            </li>
          ))}
        </ol>
        {last && !previewing && <p className="muted small">{(isDip ? vi.dip : vi.pull).noteMax}</p>}
      </section>

      <Guide items={isDip ? DIP_GUIDE : PULL_GUIDE} />
    </div>
  );
}
