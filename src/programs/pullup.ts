import { DIP_EXERCISES, DIP_STAGES, type DipKey } from './dips';

export type ExerciseKey =
  | DipKey
  | 'hang' | 'scap' | 'row' | 'flex' | 'neg' | 'band' | 'pull'
  // Core finishers
  | 'plankKnee' | 'plank' | 'sidePlank' | 'hollow';

export interface Exercise {
  name: string;
  cue: string;
  /** Short tip for a bar so low that the feet reach the floor. */
  lowBar?: string;
  /** What to do when the set is too hard. */
  easier: string;
  /** The most common beginner mistake. */
  mistake: string;
  /** Seconds per rep when the app counts the set. */
  pace?: number;
  /** Done on parallel bars. */
  parallel?: boolean;
  /** Core finisher done at the end of the session. */
  core?: boolean;
}

const BREATH = 'Thở đều, không nín thở, không rặn.';
const PELVIC = 'Thở ra thì siết nhẹ cơ sàn chậu như khi tập Kegel, hít vào thì thả.';

export const EXERCISES: Record<ExerciseKey, Exercise> = {
  ...DIP_EXERCISES,
  plankKnee: {
    name: 'Plank chống gối',
    core: true,
    cue: `Chống cẳng tay, khuỷu ngay dưới vai, gối chạm sàn. Siết bụng và mông để thân từ gối đến đầu thẳng một đường. ${BREATH}`,
    easier: 'Chống hai tay lên ghế hoặc mép giường chắc chắn thay vì sàn.',
    mistake: 'Võng lưng dưới hoặc đẩy mông lên cao.',
  },
  plank: {
    name: 'Plank cẳng tay',
    core: true,
    cue: `Như plank chống gối nhưng duỗi thẳng chân, mũi chân chống sàn. Không võng lưng, không đẩy mông cao. ${BREATH}`,
    easier: 'Hạ gối chạm sàn, giữ tiếp cho hết giờ.',
    mistake: 'Võng lưng dưới khi mỏi, nín thở.',
  },
  sidePlank: {
    name: 'Plank nghiêng',
    core: true,
    cue: `Nằm nghiêng, chống một cẳng tay, nâng hông lên thành đường thẳng từ chân đến đầu. Đổi bên sau mỗi hiệp. ${PELVIC}`,
    easier: 'Co gối và chống bằng gối dưới thay vì bàn chân.',
    mistake: 'Để hông xệ xuống, vai đổ về trước.',
  },
  hollow: {
    name: 'Hollow hold',
    core: true,
    cue: `Nằm ngửa, ép lưng dưới sát sàn, nhấc vai và hai chân lên, tay duỗi qua đầu. Đây là tư thế thân người khi kéo xà. Khó quá thì co gối. ${PELVIC}`,
    easier: 'Co gối về phía ngực, hai tay để dọc thân.',
    mistake: 'Lưng dưới hở khỏi sàn. Khi đó nâng chân cao hơn.',
  },
  hang: {
    name: 'Treo xà thụ động',
    cue: 'Nắm xà rộng hơn vai, tay duỗi thẳng, thả lỏng vai, thở đều. Tăng sức nắm và giãn khớp vai.',
    lowBar: 'co gối, đưa cẳng chân ra sau.',
    easier: 'Để mũi chân chạm ghế hoặc sàn, đỡ bớt sức nặng.',
    mistake: 'Cố bám đến lúc tuột tay. Bước xuống trước khi hết sức nắm.',
  },
  scap: {
    name: 'Kéo bả vai',
    pace: 4,
    cue: 'Treo thẳng tay, kéo hai bả vai xuống và ra sau để người nhích lên vài cm, giữ 1 giây rồi hạ. Không gập khuỷu.',
    lowBar: 'co gối, đưa cẳng chân ra sau.',
    easier: 'Để mũi chân chạm ghế, chỉ nhích vai trong tầm làm được.',
    mistake: 'Gập khuỷu để kéo người lên thay vì dùng bả vai.',
  },
  row: {
    name: 'Kéo xà thấp',
    pace: 4,
    cue: 'Xà ngang hông, người thẳng như tấm ván, gót chạm đất. Kéo ngực chạm xà, hạ chậm. Chân càng xa càng nặng.',
    easier: 'Bước chân lại gần xà để người đứng dốc hơn, hoặc co gối.',
    mistake: 'Để hông rơi xuống, chỉ kéo bằng tay.',
  },
  flex: {
    name: 'Giữ cằm trên xà',
    cue: 'Bước lên ghế để cằm vượt xà, rời chân khỏi ghế, siết lưng và tay giữ nguyên vị trí.',
    lowBar: 'co gối, đưa cẳng chân ra sau.',
    easier: 'Để một chân chạm ghế, đỡ bớt sức nặng.',
    mistake: 'Rướn cổ cho cằm qua xà trong khi vai nhô lên tai.',
  },
  neg: {
    name: 'Hạ chậm',
    cue: 'Bước ghế lên vị trí cằm trên xà, rời chân, hạ người thật chậm đến khi tay duỗi hết. Đếm thầm từng giây.',
    lowBar: 'co gối suốt lúc hạ.',
    easier: 'Hạ trong 2–3 giây, hoặc để một chân trên ghế đỡ bớt.',
    mistake: 'Rơi nhanh ở nửa dưới. Không hạ chậm được nữa thì dừng hiệp.',
  },
  band: {
    name: 'Kéo xà có dây hỗ trợ',
    pace: 5,
    cue: 'Móc dây kháng lực lên xà, đặt đầu gối hoặc bàn chân vào dây. Kéo đến cằm qua xà. Không có dây thì nhảy kéo.',
    lowBar: 'co gối, đặt gối vào dây.',
    easier: 'Dùng dây dày hơn, hoặc đứng cả hai chân vào dây.',
    mistake: 'Nảy theo dây thay vì kéo bằng lưng.',
  },
  pull: {
    name: 'Pull-up toàn phần',
    pace: 8,
    cue: 'Từ treo thẳng tay, kéo đến cằm qua xà, không đung đưa. Mỗi hiệp làm số lần sạch tối đa, dừng khi bắt đầu sai tư thế.',
    lowBar: 'co gối, không đá chân.',
    easier: 'Kéo một lần rồi hạ thật chậm, hoặc đổi sang kéo có dây.',
    mistake: 'Đung đưa, đá chân lấy đà, không duỗi hết tay.',
  },
};

export interface StageExercise {
  key: ExerciseKey;
  sets: number;
  /** Reps per set (a range like "1–2" means "as many clean reps as you can"). */
  reps?: number | string;
  /** Hold seconds per set. Exactly one of `reps` / `hold` is set. */
  hold?: number;
  /** Seconds per lowering rep (negatives). */
  tempo?: number;
  /** Rest seconds after each set; 0 for none. */
  rest: number;
}

export interface Stage {
  name: string;
  weeks: string;
  /** What to manage cleanly before moving on; none on the last stage. */
  goals?: readonly string[];
  exercises: StageExercise[];
}

export const STAGES: readonly Stage[] = [
  {
    name: 'Nền tảng',
    weeks: 'Tuần 1–2',
    goals: [
      'Treo xà 30 giây liên tục',
      'Kéo bả vai 3×8, không gập khuỷu',
      'Kéo xà thấp 3×8, ngực chạm xà',
    ],
    exercises: [
      { key: 'hang', sets: 3, hold: 20, rest: 60 },
      { key: 'scap', sets: 3, reps: 8, rest: 60 },
      { key: 'row', sets: 3, reps: 8, rest: 90 },
      { key: 'plankKnee', sets: 3, hold: 20, rest: 30 },
    ],
  },
  {
    name: 'Giữ và hạ',
    weeks: 'Tuần 3–4',
    goals: [
      'Giữ cằm trên xà 10 giây ở cả 3 hiệp',
      'Hạ chậm đủ 5 giây ở cả 3×3 lần',
      'Kéo xà thấp 3×10, người luôn thẳng',
    ],
    exercises: [
      { key: 'hang', sets: 3, hold: 30, rest: 60 },
      { key: 'flex', sets: 3, hold: 10, rest: 90 },
      { key: 'neg', sets: 3, reps: 3, tempo: 5, rest: 90 },
      { key: 'row', sets: 3, reps: 10, rest: 90 },
      { key: 'plank', sets: 3, hold: 30, rest: 30 },
    ],
  },
  {
    name: 'Có hỗ trợ',
    weeks: 'Tuần 5–6',
    goals: [
      'Kéo có dây 3×6, cằm qua xà',
      'Hạ chậm đủ 5 giây ở cả 3×4 lần',
      'Giữ cằm trên xà 15 giây ở cả 3 hiệp',
    ],
    exercises: [
      { key: 'scap', sets: 2, reps: 10, rest: 60 },
      { key: 'band', sets: 3, reps: 6, rest: 90 },
      { key: 'neg', sets: 3, reps: 4, tempo: 5, rest: 90 },
      { key: 'flex', sets: 3, hold: 15, rest: 90 },
      { key: 'sidePlank', sets: 4, hold: 20, rest: 20 },
    ],
  },
  {
    name: 'Pull-up đầu tiên',
    weeks: 'Tuần 7–8',
    exercises: [
      { key: 'pull', sets: 5, reps: '1–2', rest: 120 },
      { key: 'neg', sets: 3, reps: 5, tempo: 6, rest: 90 },
      { key: 'band', sets: 2, reps: 8, rest: 90 },
      { key: 'hang', sets: 1, hold: 45, rest: 60 },
      { key: 'hollow', sets: 3, hold: 20, rest: 30 },
    ],
  },
];

/** The bar programs: pull-ups and parallel-bar dips. Each has its own stage and log. */
export type ProgramKey = 'pull' | 'dip';
export const PROGRAMS: Record<ProgramKey, readonly Stage[]> = { pull: STAGES, dip: DIP_STAGES };

/** Completed sessions at a stage before the user is asked to check the goals (2 weeks × 3), at most one counted per day. */
export const PULL_SESSIONS_TO_STAGE_UP = 6;

/** Moves to the next stage are confirmed by the user against `Stage.goals`. */
export function readyForNextStage(stage: number, sessions: number, program: ProgramKey = 'pull'): boolean {
  return stage < PROGRAMS[program].length - 1 && sessions >= PULL_SESSIONS_TO_STAGE_UP;
}

export interface WarmupItem {
  name: string;
  seconds: number;
  cue: string;
  /** What to change halfway through. */
  half?: 'side' | 'direction';
}

/** Timed warm-up played before the first set. */
export const WARMUP: readonly WarmupItem[] = [
  { name: 'Chạy nhẹ tại chỗ', seconds: 45, cue: 'Bước hoặc chạy nhẹ, vung tay thoải mái cho người nóng dần.' },
  { name: 'Xoay vai', seconds: 30, half: 'direction', cue: 'Dang tay xoay vòng tròn từ nhỏ đến lớn. Nửa thời gian đầu xoay tới, sau đó xoay lui.' },
  { name: 'Xoay cổ tay', seconds: 30, cue: 'Đan hai tay xoay cổ tay hai chiều, rồi nắm mở bàn tay liên tục.' },
  { name: 'Chống đẩy bả vai', seconds: 30, cue: 'Chống tay lên tường hoặc sàn, tay luôn thẳng. Khép hai bả vai lại rồi đẩy ra xa.' },
  { name: 'Chống đẩy nhẹ', seconds: 45, cue: 'Chống tay lên tường hoặc chống gối, làm chậm và thoải mái. Chưa cần mỏi.' },
];

/** Optional stretches after the session. Gentle holds, never to the point of pain. */
export const COOLDOWN: readonly WarmupItem[] = [
  { name: 'Giãn lưng xô', seconds: 40, cue: 'Hai tay vịn ghế hoặc cạnh bàn chắc, lùi chân, đẩy hông ra sau và để ngực hạ xuống. Căng nhẹ, không đau.' },
  { name: 'Giãn ngực và vai trước', seconds: 40, half: 'side', cue: 'Tì cẳng tay vào khung cửa, bước nhẹ tới trước. Nửa thời gian thì đổi bên.' },
  { name: 'Giãn vai sau', seconds: 40, half: 'side', cue: 'Đưa một tay ngang ngực, tay kia ép nhẹ vào người. Nửa thời gian thì đổi bên.' },
  { name: 'Giãn cẳng tay', seconds: 40, half: 'side', cue: 'Duỗi thẳng một tay, tay kia kéo nhẹ các ngón về phía mình. Nửa thời gian thì đổi bên.' },
  { name: 'Thở chậm', seconds: 30, cue: 'Đứng hoặc ngồi thoải mái, hít vào bằng mũi, thở ra dài hơn hít vào.' },
];

export const WARMUP_SECONDS = WARMUP.reduce((a, w) => a + w.seconds, 0);

/** Placement check: the first "no" decides the starting stage. */
export const PLACEMENT: readonly { question: string; stageIfNo: number }[] = [
  { question: 'Bạn treo người trên xà được 30 giây liên tục không?', stageIfNo: 0 },
  { question: 'Bạn kéo xà thấp (người nghiêng, gót chạm đất) được 3 hiệp × 8 lần không?', stageIfNo: 0 },
  { question: 'Từ vị trí cằm trên xà, bạn hạ người chậm 5 giây được 3 lần liền không?', stageIfNo: 1 },
  { question: 'Bạn kéo xà có dây hỗ trợ được 6 lần, cằm qua xà không?', stageIfNo: 2 },
];

/** Suggested stage for the answers so far; null while more are needed. */
export function placementStage(answers: readonly boolean[]): number | null {
  const no = answers.indexOf(false);
  if (no >= 0) return PLACEMENT[no].stageIfNo;
  return answers.length >= PLACEMENT.length ? STAGES.length - 1 : null;
}

export type PullStep =
  | { kind: 'work'; exercise: StageExercise; exerciseIndex: number; set: number }
  | { kind: 'rest'; seconds: number; exerciseIndex: number; next: StageExercise };

/** Every set in order, with a rest between sets (none after the last set). */
export function buildPullSteps(stage: Stage): PullStep[] {
  const out: PullStep[] = [];
  stage.exercises.forEach((exercise, exerciseIndex) => {
    for (let set = 1; set <= exercise.sets; set++) {
      out.push({ kind: 'work', exercise, exerciseIndex, set });
      const isLastOverall = exerciseIndex === stage.exercises.length - 1 && set === exercise.sets;
      if (!isLastOverall && exercise.rest > 0) {
        const next = set < exercise.sets ? exercise : stage.exercises[exerciseIndex + 1];
        out.push({ kind: 'rest', seconds: exercise.rest, exerciseIndex, next });
      }
    }
  });
  return out;
}

/** Seconds between tapping "start hold" and the hold itself, to get on the bar or the floor. */
export const HOLD_PREP_SECONDS = 5;
/** Counted negatives: seconds to step back up on the chair between reps. */
export const CLIMB_SECONDS = 8;
/** Seconds added by one tap on "more rest". */
export const EXTRA_REST_SECONDS = 15;

/**
 * Step to save so an interrupted session can continue: the set at or after
 * `index` (a rest resumes at the set that follows it). Null when no set has
 * been finished yet or the index is not part of this stage.
 */
export function resumePoint(stage: Stage, index: number): number | null {
  const steps = buildPullSteps(stage);
  const i = steps[index]?.kind === 'rest' ? index + 1 : index;
  return i > 0 && steps[i]?.kind === 'work' ? i : null;
}

/** Sets still to do from step `index` on. */
export function setsLeft(stage: Stage, index: number): number {
  return buildPullSteps(stage).slice(index).filter((s) => s.kind === 'work').length;
}

/** Reps the app counts in a set; the high end of a range like "1–2". */
export function countedReps(e: StageExercise): number {
  return typeof e.reps === 'number' ? e.reps : Number(e.reps?.split('–').at(-1) ?? 0);
}

/** Planned reps or seconds of one set; the low end of a range like "1–2". */
export function setTarget(e: StageExercise): number {
  return e.hold ?? (typeof e.reps === 'number' ? e.reps : parseInt(e.reps ?? '0', 10));
}

export function formatDose(e: StageExercise): string {
  return e.hold ? `${e.sets}×${e.hold}s` : `${e.sets}×${e.reps}`;
}

export function formatRest(seconds: number): string {
  return seconds >= 60 && seconds % 60 === 0 ? `${seconds / 60} phút` : `${seconds}s`;
}

/** Rough session length in minutes: warm-up, work time estimate and rests. */
export function stageMinutes(stage: Stage): number {
  let s = WARMUP_SECONDS;
  for (const step of buildPullSteps(stage)) {
    if (step.kind === 'rest') s += step.seconds;
    else s += step.exercise.hold ?? 30;
  }
  return Math.round(s / 60);
}
