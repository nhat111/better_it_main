import { Link } from 'react-router';
import { DayGrid } from '../components/DayGrid';
import { ExerciseDemo } from '../components/ExerciseDemo';
import { Icon } from '../components/Icon';
import { InstallHint } from '../components/InstallHint';
import { PostureIcon } from '../components/KegelDiagram';
import { vi } from '../i18n/vi';
import { activeDays, dayKey, nextPullDay, streak, weekOf } from '../lib/date';
import { KEGEL_LEVELS, kegelMinutes } from '../programs/kegel';
import { type ExerciseKey, STAGES, stageMinutes } from '../programs/pullup';
import { resumeIndex, useProgress } from '../storage/progress';
import { useToday } from '../lib/useToday';

/** The exercise shown on the home card for each stage. */
const STAGE_SCENE: readonly ExerciseKey[] = ['scap', 'neg', 'band', 'pull'];

export function HomePage() {
  const progress = useProgress();
  const { kegel, pull } = progress;
  const today = useToday();
  const key = dayKey(today);
  const level = KEGEL_LEVELS[kegel.level];
  const stage = STAGES[pull.stage];
  const kegelToday = kegel.log[key] ?? 0;
  const pullWeek = activeDays(pull.log, today, 7);
  const kStreak = streak(kegel.log, today);

  const next = nextPullDay(pull.log, today);
  const pullStatus = vi.home.pullStatus(Boolean(pull.log[key]), dayKey(next) === key ? null : vi.weekdays[next.getDay()]);

  return (
    <div className="page">
      <div className="row-between">
        <h1 className="h1">{vi.home.title}</h1>
        {kStreak > 0 && <span className="chip warm"><Icon name="flame" size={16} />{vi.home.streak(kStreak)}</span>}
      </div>

      <DayGrid kegel={kegel.log} pull={pull.log} today={today} days={weekOf(today)} plan={next} />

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

      <Link to="/xa-don" className="program program-pull">
        <div className="program-text">
          <span className="program-name">{vi.nav.pull}</span>
          <h2 className="program-title">{stage.name}</h2>
          <span className="small">{resumeIndex(progress, key) !== null ? vi.pull.resume : pullStatus} · {vi.home.minutes(stageMinutes(stage))}</span>
          <Dots n={pullWeek} label={vi.home.pullWeek(pullWeek)} />
        </div>
        <div className="program-scene"><ExerciseDemo exercise={STAGE_SCENE[pull.stage]} name="" lowBar={pull.lowBar} size="scene" /></div>
        <span className="program-go"><Icon name="play" size={20} /></span>
      </Link>

      <InstallHint />

      <p className="muted small disclaimer">{vi.home.disclaimer}</p>
    </div>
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
