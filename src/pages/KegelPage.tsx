import { useEffect, useState } from 'react';
import { Guide } from '../components/Guide';
import { KegelDiagram, KegelPartPreview, PostureIcon } from '../components/KegelDiagram';
import { Icon } from '../components/Icon';
import { Roadmap } from '../components/Roadmap';
import { SwitchNotice } from '../components/SwitchNotice';
import { AudioToggles } from '../components/AudioToggles';
import { KEGEL_GUIDE } from '../content/guides';
import { vi } from '../i18n/vi';
import { dayKey } from '../lib/date';
import { BREATHS, type KegelPart, isSqueeze, KEGEL_LEVELS, KEGEL_DAYS_TO_LEVEL_UP, kegelMinutes, kegelParts, phaseScale } from '../programs/kegel';
import { useKegelSession } from '../session/useKegelSession';
import { completeKegel, getProgress, setProgress, update, useProgress } from '../storage/progress';

const C = 2 * Math.PI * 45;

export function KegelPage() {
  const { kegel } = useProgress();
  const level = KEGEL_LEVELS[kegel.level];
  const [viewing, setViewing] = useState<number | null>(null);
  const [demoPart, setDemoPart] = useState<KegelPart | null>(null);
  const viewIdx = viewing ?? kegel.level;
  const previewing = viewIdx !== kegel.level;
  const shown = KEGEL_LEVELS[viewIdx];
  const [message, setMessage] = useState<{ done: boolean; text: string } | null>(null);

  const s = useKegelSession(level, () => {
    const day = dayKey(new Date());
    const { next, leveledUp } = completeKegel(getProgress(), day);
    setProgress(next);
    setMessage({
      done: true,
      text: `${vi.kegel.doneToday(next.kegel.log[day])}${leveledUp ? ' ' + vi.kegel.unlocked(next.kegel.level + 1) : ''}`,
    });
  });

  const switchLevel = () => {
    update((p) => ({ ...p, kegel: { ...p.kegel, level: viewIdx, sessionsAtLevel: 0 } }));
    setViewing(null);
  };
  const view = (i: number) => setViewing(i === kegel.level ? null : i);
  const active = s.status !== 'idle';
  const t = s.phase?.type;
  const frac = s.pos?.fraction ?? 0;
  const scale = t ? phaseScale(t, frac) : 1;
  const parts = kegelParts(level);
  const nextPart = s.pos ? s.phases[s.pos.index + 1]?.part : undefined;
  const min = kegelMinutes(shown);
  useEffect(() => {
    document.querySelector('.content')?.scrollTo(0, 0);
  }, [active]);
  const last = kegel.level === KEGEL_LEVELS.length - 1;

  if (active) {
    return (
      <div className="page">
        <section className={`card trainer ${t && isSqueeze(t) ? 'squeeze' : ''}`}>
          <div className="trainer-row">
            <div className="ring">
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <circle className="ring-track" cx="50" cy="50" r="45" />
                <circle className="ring-prog" cx="50" cy="50" r="45" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} />
              </svg>
              <div className="ring-core" style={{ transform: `scale(${scale.toFixed(3)})` }}>
                <div className="phase">{t && vi.kegel.phase[t]}</div>
                <div className="count">{s.pos && Math.ceil(s.pos.remaining)}</div>
              </div>
            </div>
            <KegelDiagram type={t ?? null} fraction={frac} part={s.phase?.part} />
          </div>
          <p className="cue" aria-live="polite">
            {s.status === 'paused' ? (
              vi.kegel.paused
            ) : (
              t && (t === 'break' && nextPart ? vi.kegel.breakCue(vi.kegel.partNames[nextPart]) : vi.kegel.cue[t])
            )}
          </p>
          <p className="meta">
            {s.phase?.part ? vi.kegel.partMeta(parts.indexOf(s.phase.part) + 1, parts.length, vi.kegel.partNames[s.phase.part], s.phase.rep!, s.phase.of!) : '\u00a0'}
          </p>
          <div className="actions">
            {s.status === 'running' ? (
              <button className="btn" onClick={s.pause}>{vi.common.pause}</button>
            ) : (
              <button className="btn" onClick={s.resume}>{vi.common.resume}</button>
            )}
            <button className="btn ghost" onClick={() => { s.stop(); setMessage({ done: false, text: '' }); }}>{vi.common.stop}</button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="plan-head">
        <div>
          <h1 className="h1">{shown.name}</h1>
          <p className="muted">{vi.kegel.level(viewIdx + 1)} · {vi.home.minutes(min)}</p>
        </div>
        <span className={`chip ${previewing ? 'muted-chip' : 'warm'}`}>
          {previewing ? vi.roadmap.preview : last ? vi.roadmap.sessionsMax(kegel.sessionsAtLevel, vi.roadmap.units.day) : vi.roadmap.sessions(kegel.sessionsAtLevel, KEGEL_DAYS_TO_LEVEL_UP, vi.roadmap.units.day)}
        </span>
      </header>
      <Roadmap
        label={vi.roadmap.kegelLabel}
        items={KEGEL_LEVELS.map((l) => l.name)}
        current={kegel.level}
        viewing={viewIdx}
        onView={view}
        done={kegel.sessionsAtLevel}
        need={KEGEL_DAYS_TO_LEVEL_UP}
        unit={vi.roadmap.units.day}
      />

      <section className="card kegel-plan">
        {previewing ? (
          <SwitchNotice what={vi.roadmap.levelName(viewIdx + 1)} done={kegel.sessionsAtLevel} unit={vi.roadmap.units.day} onSwitch={switchLevel} onBack={() => view(kegel.level)} />
        ) : (
          <>
            <div role="status" className="status center-text">
              {message?.done && <><strong className="good h2">{vi.kegel.done}</strong><p className="muted small">{message.text}</p></>}
              {message && !message.done && <p className="muted small">{vi.common.stopped}</p>}
            </div>
            <button type="button" className="start-ring" onClick={() => { setMessage(null); s.start(); }}>
              <span>
                <Icon name="play" size={44} />
                {message?.done ? vi.kegel.again : vi.common.start}
              </span>
            </button>
          </>
        )}
        {!previewing && <AudioToggles />}
        <div className="posture">
          <PostureIcon posture={shown.posture} />
          <div>
            <strong>{vi.kegel.posture[shown.posture]}</strong>
            <p className="muted small">{vi.kegel.readyCue}</p>
          </div>
        </div>
        <div className="tiles">
          {(['hold', 'elevator', 'quick', 'relaxation'] as const).map((part) => {
            const off = part === 'elevator' && !shown.elevator;
            const value =
              part === 'hold' ? `${shown.reps}×${shown.hold}s`
              : part === 'elevator' ? (off ? '—' : `${shown.elevator}×`)
              : part === 'quick' ? String(shown.quick)
              : String(BREATHS);
            const label =
              part === 'elevator'
                ? off ? vi.kegel.elevatorLocked : vi.kegel.tiles.elevator
                : vi.kegel.tiles[part];
            return (
              <button
                key={part}
                type="button"
                className={`tile${off ? ' tile-off' : ''}`}
                aria-pressed={demoPart === part}
                onClick={() => setDemoPart(demoPart === part ? null : part)}
              >
                <b>{value}</b>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
        {demoPart && <KegelPartPreview key={demoPart} part={demoPart} />}
      </section>

      <Guide items={KEGEL_GUIDE} />
    </div>
  );
}
