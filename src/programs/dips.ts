import type { Exercise, Stage } from './pullup';

// Parallel-bar (dip) program for beginners. Written for a free-standing power
// tower: two short handles open at the front, a back pad and a pull-up bar on
// top. It works on long parallel bars too. Same shape as the pull-up program,
// so both share the trainer, results, voice and progression rules.

export type DipKey =
  | 'support' | 'barScap' | 'dipFoot' | 'dipNeg' | 'dipBand' | 'dip'
  // Core finishers, held up on the bars
  | 'kneeRaise' | 'tuckHold' | 'legRaise';

const DEPTH = 'đến khi khuỷu gập vuông góc';

export const DIP_EXERCISES: Record<DipKey, Exercise> = {
  support: {
    name: 'Chống thẳng tay',
    parallel: true,
    cue: 'Đứng quay lưng vào khung, nắm hai tay cầm, duỗi thẳng tay nhấc người lên. Ấn vai xuống xa tai, ngực mở, siết bụng, thở đều.',
    easier: 'Để mũi chân chạm bục hoặc sàn, đỡ bớt sức nặng.',
    mistake: 'Để vai nhô lên tai, khuỷu chùng xuống.',
  },
  barScap: {
    name: 'Nhấn bả vai',
    parallel: true,
    pace: 4,
    cue: 'Chống thẳng tay, để vai nhô nhẹ lên tai, rồi ấn vai xuống cho người nhích lên vài cm, giữ 1 giây. Khuỷu luôn thẳng.',
    easier: 'Để mũi chân chạm bục, chỉ nhích vai trong tầm làm được.',
    mistake: 'Gập khuỷu thay vì chỉ di chuyển vai.',
  },
  dipFoot: {
    name: 'Hít xà kép có chân đỡ',
    parallel: true,
    pace: 5,
    cue: `Đặt chân lên bục phía trước, hơi ngả người tới. Hạ chậm ${DEPTH}, khuỷu hướng ra sau, rồi đẩy lên thẳng tay. Chân chỉ đỡ bớt sức nặng.`,
    easier: 'Dồn thêm sức vào chân, hoặc chỉ hạ nửa tầm.',
    mistake: 'Đạp chân để bật lên thay vì đẩy bằng tay.',
  },
  dipNeg: {
    name: 'Hạ chậm xà kép',
    parallel: true,
    cue: `Bước bục lên tư thế chống thẳng tay, rời chân, hạ người thật chậm ${DEPTH}. Đặt chân xuống bục rồi bước lên lại, không cần đẩy lên.`,
    easier: 'Hạ trong 2–3 giây, hoặc để một chân trên bục đỡ bớt.',
    mistake: 'Rơi nhanh ở cuối, hạ quá sâu làm đau trước vai.',
  },
  dipBand: {
    name: 'Hít xà kép có dây',
    parallel: true,
    pace: 5,
    cue: `Quấn dây chắc vào hai tay cầm, sát trụ để không tuột, đặt hai gối lên dây. Hạ chậm ${DEPTH} rồi đẩy lên thẳng tay.`,
    easier: 'Dùng dây dày hơn, hoặc đổi sang bài có chân đỡ.',
    mistake: 'Thả rơi rồi nảy theo dây.',
  },
  dip: {
    name: 'Hít xà kép',
    parallel: true,
    pace: 6,
    cue: `Từ chống thẳng tay, hơi ngả người tới, hạ chậm ${DEPTH}, rồi đẩy lên hết tay. Dừng hiệp khi bắt đầu sai tư thế hoặc đau vai.`,
    easier: 'Đẩy lên một lần rồi hạ thật chậm, hoặc đổi sang bài có dây.',
    mistake: 'Khuỷu bè ngang, vai nhô lên tai, đung đưa lấy đà.',
  },
  kneeRaise: {
    name: 'Co gối trên xà',
    parallel: true,
    core: true,
    pace: 4,
    cue: 'Chống thẳng tay, ấn vai xuống, lưng tựa nhẹ vào đệm. Thở ra, co hai gối lên ngang hông, rồi hạ chân chậm. Không đung đưa.',
    easier: 'Co từng chân một.',
    mistake: 'Vung chân lấy đà, để vai nhô lên tai.',
  },
  tuckHold: {
    name: 'Giữ gối co',
    parallel: true,
    core: true,
    cue: 'Chống thẳng tay, lưng tựa nhẹ vào đệm, co hai gối lên ngang hông và giữ nguyên. Ấn vai xuống, thở đều, không nín thở.',
    easier: 'Giữ một gối, đổi chân giữa chừng.',
    mistake: 'Nín thở, để gối rơi dần xuống.',
  },
  legRaise: {
    name: 'Nâng chân thẳng',
    parallel: true,
    core: true,
    pace: 5,
    cue: 'Chống thẳng tay, ấn vai xuống, lưng tựa nhẹ vào đệm. Thở ra, nâng hai chân thẳng ra trước, cao tới đâu còn giữ được lưng thì dừng, rồi hạ chậm.',
    easier: 'Hơi co gối, hoặc quay lại bài co gối.',
    mistake: 'Vung chân lấy đà, ngả lưng ra sau.',
  },
};

export const DIP_STAGES: readonly Stage[] = [
  {
    name: 'Chống vững',
    weeks: 'Tuần 1–2',
    goals: [
      'Chống thẳng tay 30 giây liên tục',
      'Nhấn bả vai 3×8, khuỷu luôn thẳng',
      'Hít xà kép có chân đỡ 3×8, khuỷu gập vuông góc',
    ],
    exercises: [
      { key: 'support', sets: 3, hold: 15, rest: 60 },
      { key: 'barScap', sets: 3, reps: 8, rest: 60 },
      { key: 'dipFoot', sets: 3, reps: 8, rest: 90 },
      { key: 'kneeRaise', sets: 3, reps: 8, rest: 60 },
    ],
  },
  {
    name: 'Hạ có kiểm soát',
    weeks: 'Tuần 3–4',
    goals: [
      'Hạ chậm đủ 5 giây ở cả 3×3 lần, không đau vai',
      'Hít xà kép có chân đỡ 3×10',
      'Giữ gối co 10 giây ở cả 3 hiệp',
    ],
    exercises: [
      { key: 'support', sets: 3, hold: 30, rest: 60 },
      { key: 'dipNeg', sets: 3, reps: 3, tempo: 5, rest: 90 },
      { key: 'dipFoot', sets: 3, reps: 10, rest: 90 },
      { key: 'tuckHold', sets: 3, hold: 10, rest: 60 },
    ],
  },
  {
    name: 'Đẩy có hỗ trợ',
    weeks: 'Tuần 5–6',
    goals: [
      'Hít xà kép có dây 3×6, đẩy hết tay',
      'Hạ chậm đủ 5 giây ở cả 3×4 lần',
      'Co gối trên xà 3×10, không đung đưa',
    ],
    exercises: [
      { key: 'barScap', sets: 2, reps: 10, rest: 60 },
      { key: 'dipBand', sets: 3, reps: 6, rest: 90 },
      { key: 'dipNeg', sets: 3, reps: 4, tempo: 5, rest: 90 },
      { key: 'kneeRaise', sets: 3, reps: 10, rest: 60 },
    ],
  },
  {
    name: 'Hít xà kép đầu tiên',
    weeks: 'Tuần 7–8',
    exercises: [
      { key: 'dip', sets: 5, reps: '1–3', rest: 120 },
      { key: 'dipNeg', sets: 3, reps: 5, tempo: 5, rest: 90 },
      { key: 'dipBand', sets: 2, reps: 8, rest: 90 },
      { key: 'legRaise', sets: 3, reps: 6, rest: 60 },
    ],
  },
];
