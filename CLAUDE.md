# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project
ManFit: a PWA for Vietnamese men — guided Kegel (pelvic floor) training and a beginner
pull-up program. Same stack and conventions as KoDevTalk (github.com/nhat111/korean-practice).

## Rules
- **UI text in Vietnamese**, kept in `src/i18n/vi.ts`. Exercise content lives in
  `src/programs/*.ts` and `src/content/guides.ts`. Code, comments, commits in English.
- **No backend, no accounts.** All state is one localStorage object (`bm:progress:v1`) handled
  by `src/storage/progress.ts`. Every read and import goes through `parseProgress`, so bad data
  never crashes the app. `fromLegacy` migrates the first single-file version (`kegelCoach.v1`).
- Program logic is pure and unit-tested (`src/programs`, `src/storage`, `src/lib/date.ts`).
  Timers (`src/session/*`) use `performance.now()` deltas, never tick counting.
- Health content stays conservative and factual: no medical claims beyond what is well
  established, and keep the "see a doctor" guidance.

## Structure
- `src/pages/` Home, Kegel, Xà đơn, Tiến độ, Cài đặt (routes `/`, `/kegel`, `/xa-don`, `/xa-kep`, `/tien-do`, `/cai-dat`)
- UI is picture-first: keep on-screen text to a few words, and put explanations in the collapsed guides or the
  tap-to-expand exercise rows. Teal = Kegel, amber = pull-ups (home cards, calendar). While a session runs, the
  page shows only the trainer.
- Kegel session = parts hold → elevator (level 3+) → quick → relaxation breathing; posture per level
  (lying → sitting → standing). Built by `buildKegelPhases`; ring size from `phaseScale`.
  `KegelDiagram` (trunk canister: diaphragm + pelvic-floor sling, driven by `diagramState`) shows
  live in the trainer and as looping part previews (`partPreview`) when a part tile is tapped.
- Progression: a Kegel level needs 6 training days, a pull-up stage 6 sessions and then the user
  confirms `Stage.goals` (never automatic); only the first session of a
  day counts (`completeKegel` / `completePull`), every session is still logged.
- Home shows this week in `DayGrid` (also the 28-day calendar on Tiến độ); `nextPullDay` suggests the next pull-up day, ringed there (rest day between, 3 per 7 days).
- Theme: `prefs.theme` auto/light/dark sets `data-theme` on <html> (`src/lib/theme.ts`).
- Two bar programs, `PROGRAMS.pull` and `PROGRAMS.dip` (parallel bars, `src/programs/dips.ts`), share `PullPage`, `usePullSession` and the
  storage functions (last argument `program`). Stage, log and draft are separate (`progress.pull` / `progress.dip`); set results of both are in `pull.results`.
  Parallel-bar exercises have `parallel: true` and use the `bars` demo view. Dips stop at a right angle in the elbow: keep that in every cue.
- Pull-up beginners: `PLACEMENT` questions suggest a starting stage (`PlacementCheck`, until `pull.placed`),
  `WARMUP` plays before the first set (`COOLDOWN` stretches are offered after the session is saved), each exercise has an `easier` version and a common `mistake`;
  with `pull.lowBar` on (user's bar is too low), bar hangs show a `lowBar` tip and `lowBarDemo` bends the figure's knees. Keep these short: the trainer must fit a 375×667 screen.
- Set results: every pull-up set is saved in `pull.results` (`recordSet`; reps, or seconds for holds) and can be
  corrected during the rest (`LastSetStepper`). Exercises with `tempo` offer a counted mode (lowering/climbing).
- `src/session/` `useKegelSession` (auto-pauses when the page is hidden), `usePullSession` (5 s prep before
  holds; each step reached is saved as `pull.draft` so today's session can be resumed)
- `src/programs/demos.ts` + `src/components/ExerciseDemo.tsx` animated illustrated demos (one per
  pull-up exercise; keyframe poses in a 120×140 box, eased and looped; static under reduced motion).
  Worked muscles are tinted on the figure.
- Core finishers (plankKnee → plank → sidePlank → hollow) close each pull-up stage; they are
  `EXERCISES[k].core` and render in the `floor` demo view.
- `src/programs/muscles.ts` muscles per exercise (primary/secondary); `MuscleMap` (front/back body
  map) and `MuscleChips` render them. Keep muscle claims standard and conservative.
- Hands-free (`prefs.handsFree`, on by default): after one tap `usePullSession` runs warm-up, every set (holds timed,
  reps counted at `Exercise.pace`), rests and cool-down by itself. The next exercise is explained during the rest before it.
  Never add a step that needs a tap mid-session; every timer can be paused, and sets pause when the page is hidden.
- Voice (`prefs.voice`, off by default; `prefs.voiceName` female/male): natural clips made ahead of time (Edge TTS, `public/audio/voice/<voice>/<clipKey>.mp3`).
  Texts are in `vi.voice`, `EXERCISES[k].cue` and `WARMUP`/`COOLDOWN`; cues are built only in `src/voice/lines.ts`. After changing any of them
  run `npm run tts` (needs `pip install edge-tts` + ffmpeg) and commit the clips: a test fails while a line has none or
  a cue is longer than its slot. `src/lib/speech.ts` plays them, with the phone's voice as fallback. Beeps must stay sufficient on their own.
- Music (`prefs.music`, on by default): `src/lib/music.ts` loops `calm` (Kegel, stretches) or `beat` (pull-ups), lower while the
  voice speaks. Original tracks rendered by `scripts/make_music.py`. `/audio/` is cached on first use, not precached.
- `src/lib/device.ts` beep, vibrate, screen wake lock
- `sw/sw.js` service worker template; `vite.config.ts` injects precache list + version
- `scripts/make_icons.py` renders `public/icons/*`

## Commands
`npm run dev`, `npm run check` (oxlint + vitest + tsc + vite build — must pass before pushing).
