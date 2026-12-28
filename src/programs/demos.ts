import type { ExerciseKey } from './pullup';

// Keyframes for the animated exercise demos, drawn in a 120 × 140 box.
//
// - 'front' view (bar exercises): the person faces the viewer, centred on
//   x = 60. Poses give the LEFT side of the body (x < 60); the renderer
//   mirrors it. Hands grip the bar at y = HIGH_BAR_Y, wider than shoulders.
// - 'side' view (inverted row): the person lies under a low bar, heels on the
//   floor, head to the right. Poses are absolute.
//
// `ExerciseDemo` eases between keyframes and loops.

export type Point = readonly [number, number];

export interface Pose {
  head: Point;
  shoulder: Point;
  elbow: Point;
  hand: Point;
  hip: Point;
  knee: Point;
  foot: Point;
  /** Side view only: where the toes point (shoe direction). */
  toe?: Point;
  /** Side view only: the far arm, when it does something different (side plank). */
  elbow2?: Point;
  hand2?: Point;
}

export interface Keyframe {
  pose: Pose;
  /** Milliseconds to move from the previous keyframe into this one. */
  ms: number;
  /** Milliseconds to stay on this pose. */
  hold: number;
  /** Short caption shown while moving into / holding this pose. */
  label: string;
}

// 'bars': on the dip handles of a power tower, seen from the side, facing away from it (right).
// 'side': under a low bar (row). 'floor': on the floor, no bar (planks).
export type View = 'front' | 'side' | 'floor' | 'bars';

export interface Demo {
  view: View;
  band?: boolean;
  /** 'bars' view: a box under the feet. */
  box?: boolean;
  /** Side/floor view: belly faces the floor (plank) rather than the ceiling. */
  prone?: boolean;
  frames: Keyframe[];
}

export const CENTER_X = 60;
export const HIGH_BAR_Y = 22;
export const LOW_BAR_Y = 76;
export const FLOOR_Y = 134;
export const DIP_BAR_Y = 72;
/** Top of the box used for foot-supported dips. */
export const BOX_Y = 119;

/** Shift a pose vertically (body rising or sinking as one piece). */
const up = (p: Pose, dy: number, keepHands = true): Pose => {
  const m = (q: Point): Point => [q[0], q[1] - dy];
  return {
    head: m(p.head), shoulder: m(p.shoulder), elbow: m(p.elbow), hand: keepHands ? p.hand : m(p.hand),
    hip: m(p.hip), knee: m(p.knee), foot: m(p.foot),
  };
};

// Passive dead hang: arms straight, shoulders shrugged toward the ears.
const HANG: Pose = {
  head: [60, 42], shoulder: [47, 53], elbow: [42, 37], hand: [38, HIGH_BAR_Y],
  hip: [52, 89], knee: [53, 111], foot: [54, 132],
};
const HANG_BREATH: Pose = { ...up(HANG, -1), elbow: [42, 37.5] };
// Active hang / scapular pull: shoulders pulled down, neck long, body up a little.
const SCAP: Pose = {
  head: [60, 34], shoulder: [47, 48], elbow: [42, 35], hand: [38, HIGH_BAR_Y],
  hip: [52, 84], knee: [53, 106], foot: [54, 127],
};
// Halfway up: elbows flaring out and down.
const MID: Pose = {
  head: [60, 24], shoulder: [47, 39], elbow: [35, 40], hand: [38, HIGH_BAR_Y],
  hip: [52, 75], knee: [53, 97], foot: [54, 118],
};
// Chin over the bar, elbows tucked down beside the ribs.
const TOP: Pose = {
  head: [60, 11], shoulder: [47, 30], elbow: [36, 43], hand: [38, HIGH_BAR_Y],
  hip: [52, 66], knee: [53, 88], foot: [54, 109],
};
const TOP_BREATH = up(TOP, -1);

// Knees bent, in a resistance band or to clear the floor under a low bar: shins fold back, so they look short from the front.
const bentLegs = (p: Pose): Pose => ({ ...p, knee: [53, p.hip[1] + 21], foot: [55, p.hip[1] + 33] });
const BAND_HANG = bentLegs(HANG);
const BAND_MID = bentLegs(MID);
const BAND_TOP = bentLegs(TOP);

// Inverted (Australian) row, side view.
const ROW_DOWN: Pose = {
  head: [92, 100], shoulder: [82, 106], elbow: [83, 91], hand: [84, LOW_BAR_Y],
  hip: [56, 117], knee: [37, 126], foot: [18, FLOOR_Y - 2],
};
const ROW_UP: Pose = {
  head: [89, 80], shoulder: [79, 88], elbow: [68, 92], hand: [84, LOW_BAR_Y],
  hip: [55, 106], knee: [36, 121], foot: [18, FLOOR_Y - 2],
};

// Planks, side view on the floor, head to the right.
const PLANK: Pose = {
  head: [95, 107], shoulder: [84, 112], elbow: [85, 128], hand: [99, 129],
  hip: [56, 118], knee: [37, 124], foot: [21, 128], toe: [18, 134],
};
const PLANK_BREATH: Pose = { ...PLANK, hip: [56, 117.2], knee: [37, 123.6] };
const PLANK_KNEE: Pose = {
  head: [95, 107], shoulder: [84, 112], elbow: [85, 128], hand: [99, 129],
  hip: [61, 121], knee: [45, 130], foot: [30, 123], toe: [26, 119],
};
const PLANK_KNEE_BREATH: Pose = { ...PLANK_KNEE, hip: [61, 120.2] };
// Side plank seen from the front: hips start low, then lift into a line; top hand on the hip.
const SIDE_LOW: Pose = {
  head: [94, 104], shoulder: [84, 110], elbow: [85, 128], hand: [99, 129],
  hip: [56, 124], knee: [38, 128], foot: [22, 130], toe: [19, 134], elbow2: [74, 104], hand2: [60, 119],
};
const SIDE_UP: Pose = { ...SIDE_LOW, hip: [56, 117], knee: [38, 124], hand2: [60, 113], elbow2: [74, 101] };
// Hollow hold: lower back on the floor, shoulders and legs lifted, arms overhead.
const HOLLOW: Pose = {
  head: [89, 118], shoulder: [80, 123], elbow: [93, 116], hand: [106, 111],
  hip: [56, 130], knee: [40, 126], foot: [23, 121], toe: [18, 119],
};
const HOLLOW_BREATH: Pose = { ...HOLLOW, knee: [40, 126.8], foot: [23, 122.5], toe: [18, 120.5], head: [89, 118.8] };

// Parallel bars, side view: hand fixed on the bar, elbow travelling back, chest a little forward.
const DIP_HAND: Point = [61, DIP_BAR_Y];
const DIP_UP: Pose = {
  head: [65, 27], shoulder: [61, 42], elbow: [59, 57], hand: DIP_HAND,
  hip: [57, 72], knee: [60, 94], foot: [44, 107], toe: [39, 111],
};
const DIP_MID: Pose = {
  head: [69, 37], shoulder: [64, 51.5], elbow: [53, 59], hand: DIP_HAND,
  hip: [56, 81], knee: [60, 103], foot: [43, 114], toe: [38, 118],
};
const DIP_DOWN: Pose = {
  head: [74, 47], shoulder: [67, 61], elbow: [52, 60], hand: DIP_HAND,
  hip: [55, 89], knee: [60, 111], foot: [42, 120], toe: [37, 124],
};
const legsDown = (p: Pose): Pose => ({ ...p, knee: [58, p.hip[1] + 22], foot: [55, p.hip[1] + 44], toe: [61, p.hip[1] + 47] });
const SUPPORT = legsDown(DIP_UP);
const SUPPORT_BREATH: Pose = { ...SUPPORT, head: [65, 27.8], shoulder: [61, 42.6] };
// Shoulders shrugged to the ears: the whole body sinks while the arms stay straight.
const SHRUG: Pose = legsDown({ ...DIP_UP, head: [65, 31], shoulder: [61, 48], elbow: [59.5, 60], hip: [57, 78] });
const FOOT_ON_BOX = { foot: [76, 114] as Point, toe: [83, 116] as Point };
const DIP_FOOT_UP: Pose = { ...DIP_UP, ...FOOT_ON_BOX, knee: [73, 91] };
const DIP_FOOT_DOWN: Pose = { ...DIP_DOWN, ...FOOT_ON_BOX, knee: [77, 92] };
const TUCK: Pose = { ...DIP_UP, hip: [58, 73], knee: [79, 67], foot: [77, 89], toe: [83, 92] };
const TUCK_BREATH: Pose = { ...TUCK, knee: [79, 68], foot: [77, 90], toe: [83, 93] };
const LEGS_OUT: Pose = { ...DIP_UP, hip: [58, 73], knee: [80, 74], foot: [102, 75], toe: [106, 70] };

export const DEMOS: Record<ExerciseKey, Demo> = {
  support: {
    view: 'bars',
    frames: [
      { pose: SUPPORT, ms: 1500, hold: 300, label: 'Tay thẳng, ấn vai xuống xa tai' },
      { pose: SUPPORT_BREATH, ms: 1500, hold: 300, label: 'Siết bụng, thở đều' },
    ],
  },
  barScap: {
    view: 'bars',
    frames: [
      { pose: SHRUG, ms: 800, hold: 600, label: 'Để vai nhô lên tai, tay thẳng' },
      { pose: SUPPORT, ms: 700, hold: 900, label: 'Ấn vai xuống, người nhích lên' },
    ],
  },
  dipFoot: {
    view: 'bars',
    box: true,
    frames: [
      { pose: DIP_FOOT_UP, ms: 1000, hold: 400, label: 'Đẩy lên thẳng tay' },
      { pose: DIP_FOOT_DOWN, ms: 1600, hold: 400, label: 'Hạ chậm, chân đỡ một phần' },
    ],
  },
  dipNeg: {
    view: 'bars',
    frames: [
      { pose: DIP_UP, ms: 900, hold: 800, label: 'Bắt đầu: chống thẳng tay' },
      { pose: DIP_MID, ms: 2500, hold: 0, label: 'Hạ thật chậm… 3, 4' },
      { pose: DIP_DOWN, ms: 2500, hold: 700, label: 'Hạ thật chậm… 5, khuỷu vuông góc' },
    ],
  },
  dipBand: {
    view: 'bars',
    band: true,
    frames: [
      { pose: DIP_UP, ms: 900, hold: 400, label: 'Đẩy lên thẳng tay' },
      { pose: DIP_DOWN, ms: 1600, hold: 400, label: 'Hạ chậm, dây đỡ một phần' },
    ],
  },
  dip: {
    view: 'bars',
    frames: [
      { pose: DIP_UP, ms: 900, hold: 500, label: 'Đẩy lên thẳng tay' },
      { pose: DIP_MID, ms: 800, hold: 0, label: 'Ngả người tới, khuỷu ra sau' },
      { pose: DIP_DOWN, ms: 800, hold: 400, label: 'Khuỷu gập vuông góc thì dừng' },
    ],
  },
  kneeRaise: {
    view: 'bars',
    frames: [
      { pose: SUPPORT, ms: 1300, hold: 400, label: 'Hạ chân chậm, không đung đưa' },
      { pose: TUCK, ms: 800, hold: 500, label: 'Thở ra, co gối ngang hông' },
    ],
  },
  tuckHold: {
    view: 'bars',
    frames: [
      { pose: TUCK, ms: 1400, hold: 300, label: 'Giữ gối ngang hông' },
      { pose: TUCK_BREATH, ms: 1400, hold: 300, label: 'Ấn vai xuống, thở đều' },
    ],
  },
  legRaise: {
    view: 'bars',
    frames: [
      { pose: SUPPORT, ms: 1500, hold: 400, label: 'Hạ chân chậm, không đung đưa' },
      { pose: LEGS_OUT, ms: 1000, hold: 400, label: 'Thở ra, nâng chân thẳng ra trước' },
    ],
  },
  plankKnee: {
    view: 'floor',
    prone: true,
    frames: [
      { pose: PLANK_KNEE, ms: 1400, hold: 300, label: 'Gối chạm sàn, thân thẳng từ gối đến đầu' },
      { pose: PLANK_KNEE_BREATH, ms: 1400, hold: 300, label: 'Siết bụng, thở đều' },
    ],
  },
  plank: {
    view: 'floor',
    prone: true,
    frames: [
      { pose: PLANK, ms: 1400, hold: 300, label: 'Thân thẳng một đường, không võng lưng' },
      { pose: PLANK_BREATH, ms: 1400, hold: 300, label: 'Siết bụng và mông, thở đều' },
    ],
  },
  sidePlank: {
    view: 'floor',
    prone: true,
    frames: [
      { pose: SIDE_LOW, ms: 900, hold: 400, label: 'Nằm nghiêng, chống cẳng tay' },
      { pose: SIDE_UP, ms: 900, hold: 1600, label: 'Nâng hông, thở ra siết nhẹ sàn chậu' },
    ],
  },
  hollow: {
    view: 'floor',
    frames: [
      { pose: HOLLOW, ms: 1500, hold: 300, label: 'Lưng dưới ép sát sàn, nhấc vai và chân' },
      { pose: HOLLOW_BREATH, ms: 1500, hold: 300, label: 'Thở ra siết nhẹ sàn chậu, hít vào thả' },
    ],
  },
  hang: {
    view: 'front',
    frames: [
      { pose: HANG, ms: 1600, hold: 300, label: 'Treo thẳng tay, thả lỏng, thở đều' },
      { pose: HANG_BREATH, ms: 1600, hold: 300, label: 'Treo thẳng tay, thả lỏng, thở đều' },
    ],
  },
  scap: {
    view: 'front',
    frames: [
      { pose: HANG, ms: 800, hold: 600, label: 'Treo thả lỏng, vai nhô lên tai' },
      { pose: SCAP, ms: 700, hold: 900, label: 'Kéo vai xuống xa tai, tay vẫn thẳng' },
    ],
  },
  row: {
    view: 'side',
    frames: [
      { pose: ROW_DOWN, ms: 1400, hold: 400, label: 'Hạ chậm, người thẳng như tấm ván' },
      { pose: ROW_UP, ms: 900, hold: 500, label: 'Kéo ngực chạm xà' },
    ],
  },
  flex: {
    view: 'front',
    frames: [
      { pose: TOP, ms: 1200, hold: 100, label: 'Giữ cằm trên xà, siết lưng và tay' },
      { pose: TOP_BREATH, ms: 1200, hold: 100, label: 'Giữ cằm trên xà, siết lưng và tay' },
    ],
  },
  neg: {
    view: 'front',
    frames: [
      { pose: TOP, ms: 900, hold: 800, label: 'Bắt đầu: cằm trên xà' },
      { pose: MID, ms: 2500, hold: 0, label: 'Hạ thật chậm… 3, 4' },
      { pose: HANG, ms: 2500, hold: 700, label: 'Hạ thật chậm… 5, duỗi hết tay' },
    ],
  },
  band: {
    view: 'front',
    band: true,
    frames: [
      { pose: BAND_HANG, ms: 1500, hold: 500, label: 'Gối đặt trong dây, hạ có kiểm soát' },
      { pose: BAND_MID, ms: 500, hold: 0, label: 'Dây đỡ một phần, kéo lên' },
      { pose: BAND_TOP, ms: 600, hold: 500, label: 'Cằm qua xà' },
    ],
  },
  pull: {
    view: 'front',
    frames: [
      { pose: HANG, ms: 1800, hold: 500, label: 'Hạ hết tay' },
      { pose: SCAP, ms: 400, hold: 100, label: 'Kéo vai xuống trước' },
      { pose: MID, ms: 500, hold: 0, label: 'Kéo khuỷu tay xuống hông' },
      { pose: TOP, ms: 500, hold: 500, label: 'Cằm qua xà' },
    ],
  },
};

/** The same bar exercise with bent knees, for a bar too low to hang from at full length. */
export function lowBarDemo(d: Demo): Demo {
  if (d.view !== 'front') return d;
  return { ...d, frames: d.frames.map((f) => ({ ...f, pose: bentLegs(f.pose) })) };
}
/** Floor under a low bar in the front view: just below the bent legs. */
export const LOW_BAR_FLOOR_Y = 131;

export function demoDuration(d: Demo): number {
  return d.frames.reduce((a, f) => a + f.ms + f.hold, 0);
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function mix(a: Pose, b: Pose, t: number): Pose {
  return {
    head: lerp(a.head, b.head, t),
    shoulder: lerp(a.shoulder, b.shoulder, t),
    elbow: lerp(a.elbow, b.elbow, t),
    hand: lerp(a.hand, b.hand, t),
    hip: lerp(a.hip, b.hip, t),
    knee: lerp(a.knee, b.knee, t),
    foot: lerp(a.foot, b.foot, t),
    toe: a.toe && b.toe ? lerp(a.toe, b.toe, t) : b.toe,
    elbow2: a.elbow2 && b.elbow2 ? lerp(a.elbow2, b.elbow2, t) : b.elbow2,
    hand2: a.hand2 && b.hand2 ? lerp(a.hand2, b.hand2, t) : b.hand2,
  };
}

/**
 * Pose and caption at `ms` into the loop. Each keyframe is entered from the
 * previous one (the first from the last), so the loop is seamless.
 */
export function poseAt(d: Demo, ms: number): { pose: Pose; label: string } {
  const total = demoDuration(d);
  let t = ((ms % total) + total) % total;
  const n = d.frames.length;
  for (let i = 0; i < n; i++) {
    const f = d.frames[i];
    const prev = d.frames[(i - 1 + n) % n];
    if (t < f.ms) return { pose: mix(prev.pose, f.pose, ease(t / f.ms)), label: f.label };
    t -= f.ms;
    if (t < f.hold) return { pose: f.pose, label: f.label };
    t -= f.hold;
  }
  const last = d.frames[n - 1];
  return { pose: last.pose, label: last.label };
}

/** Mirror a left-side point to the right side of a front-view figure. */
export const mirror = (p: Point): Point => [2 * CENTER_X - p[0], p[1]];
