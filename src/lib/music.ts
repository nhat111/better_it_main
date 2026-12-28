import { getProgress } from '../storage/progress';
import { audioContext, loadAudio } from './audio';

// Quiet background loops during a session (rendered by scripts/make_music.py).
// Volume goes through Web Audio because iOS ignores <audio>.volume.

export type Track = 'calm' | 'beat';

const VOLUME = 0.3;
/** Under a spoken cue. */
const DUCKED = 0.1;
/**
 * The files are periodic and longer than one loop, so looping between two
 * points inside them hides the padding MP3 encoders add at both ends.
 */
const LOOP_START = 0.5;
const LOOP_SECONDS: Record<Track, number> = { calm: 64, beat: 64 };

const buffers = new Map<Track, Promise<AudioBuffer>>();
let playing: { track: Track; source: AudioBufferSourceNode; gain: GainNode } | null = null;
/** What should be playing, also while its file is still loading. */
let wanted: Track | null = null;
let duckedUntil = 0;

const load = (track: Track) => {
  let b = buffers.get(track);
  if (!b) {
    b = loadAudio(`/audio/music/${track}-v1.mp3`);
    buffers.set(track, b);
    b.catch(() => buffers.delete(track));
  }
  return b;
};

function fadeOut(seconds: number): void {
  if (!playing) return;
  const { source, gain } = playing;
  const t = audioContext().currentTime;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setTargetAtTime(0, t, seconds / 4);
  source.stop(t + seconds * 1.5);
  playing = null;
}

/** Starts or cross-fades to `track`; does nothing when it already plays or music is off. */
export async function playMusic(track: Track): Promise<void> {
  if (!getProgress().prefs.music) return;
  wanted = track;
  if (playing?.track === track) return;
  try {
    const buffer = await load(track);
    if (wanted !== track || playing?.track === track) return;
    fadeOut(3);
    const ctx = audioContext();
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = LOOP_START;
    source.loopEnd = LOOP_START + LOOP_SECONDS[track];
    gain.gain.value = 0;
    source.connect(gain).connect(ctx.destination);
    source.start(0, LOOP_START);
    playing = { track, source, gain };
    const t = ctx.currentTime;
    gain.gain.setTargetAtTime(duckedUntil > t ? DUCKED : VOLUME, t, 1);
    if (duckedUntil > t) gain.gain.setTargetAtTime(VOLUME, duckedUntil, 0.6);
  } catch {
    /* music is optional */
  }
}

export function stopMusic(fadeSeconds = 1.5): void {
  wanted = null;
  fadeOut(fadeSeconds);
}

/** Lowers the music for `seconds` while a cue is spoken. */
export function duckMusic(seconds: number): void {
  const t = audioContext().currentTime;
  duckedUntil = t + seconds;
  if (!playing) return;
  const g = playing.gain.gain;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(DUCKED, t, 0.1);
  g.setTargetAtTime(VOLUME, duckedUntil, 0.6);
}
