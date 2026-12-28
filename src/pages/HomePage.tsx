import { Link } from 'react-router';
import { DayGrid } from '../components/DayGrid';
import { ExerciseDemo } from '../components/ExerciseDemo';
import { Icon } from '../components/Icon';
import { InstallHint } from '../components/InstallHint';
import { PostureIcon } from '../components/KegelDiagram';
import { vi } from '../i18n/vi';
import { activeDays, dayKey, mergeLogs, nextPullDay, streak, weekOf } from '../lib/date';
import { KEGEL_LEVELS, kegelMinutes } from '../programs/kegel';
import { type ExerciseKey, type ProgramKey, PROGRAMS, stageMinutes } from '../programs/pullup';
import { type Progress, resumeIndex, useProgress } from '../storage/progress';
import { useToday } from '../lib/useToday';

/** The exercise shown on the home card for each stage. */
const STAGE_SCENE: Record<ProgramKey, readonly ExerciseKey[]> = { pull: ['scap', 'neg', 'band', 'pull'], dip: ['dipFoot', 'dipNeg', 'dipBand', 'dip'] };

export function HomePage() {
  const progress = useProgress();
  const { kegel, pull, dip } = progress;
  const today = useToday();
  const key = dayKey(today);
  const level = KEGEL_LEVELS[kegel.level];
  const kegelToday = kegel.log[key] ?? 0;
  const kStreak = streak(kegel.log, today);

  // The ring marks the nearest bar day; dips count only once the user has started them.
  const nextPull = nextPullDay(pull.log, today);
  const nextDip = Object.keys(dip.log).length > 0 ? nextPullDay(dip.log, today) : nextPull;
  const next = nextDip < nextPull ? nextDip : nextPull;

  return (
    <div className="page">
      <div className="row-between">
        <h1 className="h1">{vi.home.title}</h1>
        {kStreak > 0 && <span className="chip warm"><Icon name="flame" size={16} />{vi.home.streak(kStreak)}</span>}
      </div>

      <DayGrid kegel={kegel.log} pull={mergeLogs(pull.log, dip.log)} today={today} days={weekOf(today)} plan={next} />

      <Link to="/kegel" className="program program-kegel">
        <div className="program-text">
          <span className="program-name">{vi.nav.kegel}</span>
          <h2 className="program-title">{level.name}</h2>
          <span className="small">{vi.home.minutes(kegelMinutes(level))}</span>
          <Dots n={kegelToday} label={vi.home.kegelToday(kegelToday)} />
        </div>
        <div className="program-scene"><PostureIcon posture={level.posture} /></div>
        <span className="program-go"><Icon name="play" size={20} /></span>
      </Link>

      <BarCard program="pull" progress={progress} today={today} />
      <BarCard program="dip" progress={progress} today={today} />

      <InstallHint />

      <p className="muted small disclaimer">{vi.home.disclaimer}</p>
    </div>
  );
}

function BarCard({ program, progress, today }: { program: ProgramKey; progress: Progress; today: Date }) {
  const { stage: i, log } = progress[program];
  const stage = PROGRAMS[program][i];
  const key = dayKey(today);
  const next = nextPullDay(log, today);
  const week = activeDays(log, today, 7);
  const status = vi.home.pullStatus(Boolean(log[key]), dayKey(next) === key ? null : vi.weekdays[next.getDay()]);
  return (
    <Link to={program === 'pull' ? '/xa-don' : '/xa-kep'} className="program program-pull">
      <div className="program-text">
        <span className="program-name">{vi.nav[program]}</span>
        <h2 className="program-title">{stage.name}</h2>
        <span className="small">{resumeIndex(progress, key, program) !== null ? vi.pull.resume : status} · {vi.home.minutes(stageMinutes(stage))}</span>
        <Dots n={week} label={vi.home.pullWeek(week)} />
      </div>
      <div className="program-scene"><ExerciseDemo exercise={STAGE_SCENE[program][i]} name="" lowBar={progress.pull.lowBar} size="scene" /></div>
      <span className="program-go"><Icon name="play" size={20} /></span>
    </Link>
  );
}

function Dots({ n, label }: { n: number; label: string }) {
  return (
    <span className="dots">
      {[0, 1, 2].map((i) => <i key={i} className={i < n ? 'on' : ''} />)}
      <span>{label}</span>
    </span>
  );
}
