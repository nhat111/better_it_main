import { getProgress } from '../storage/progress';
import { clipSeconds, clipUrl, CLIP_GAP } from '../voice/clips';
import { allLines } from '../voice/lines';
import { audioContext, loadAudio } from './audio';
import { duckMusic } from './music';

// Spoken cues: natural-voice clips made ahead of time (scripts/tts.py). A cue
// is one or more lines played back to back. If a clip is missing or cannot be
// loaded, the phone's own Vietnamese voice reads the cue instead. Opt-in; the
// beeps keep working with or without it.

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
/** Short words like "Siết" have to land on the beat, so they stay decoded. */
/** By URL, so each voice has its own. */
const shortClips = new Map<string, AudioBuffer>();
const SHORT_SECONDS = 2;

let cueId = 0;
let current: { gain: GainNode; sources: AudioBufferSourceNode[] } | null = null;

export const voiceOn = () => getProgress().prefs.voice;
const voiceName = () => getProgress().prefs.voiceName;

async function clip(line: string): Promise<AudioBuffer> {
  const voice = voiceName();
  const url = clipUrl(line, voice);
  const known = shortClips.get(url);
  if (known) return known;
  if (clipSeconds(line, voice) === undefined) throw new Error('no clip');
  const buffer = await loadAudio(url);
  if (buffer.duration < SHORT_SECONDS) shortClips.set(url, buffer);
  return buffer;
}

function speakOnDevice(text: string): void {
  // Android reports "vi_VN", everything else "vi-VN".
  const voice = synth?.getVoices().find((v) => /^vi\b|^vi_/i.test(v.lang));
  if (!synth || !voice) return;
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = 'vi-VN';
  u.rate = 0.85;
  synth.speak(u);
}

/** Says `lines` in order, replacing whatever is being said, so a cue is never late. */
export function speak(...lines: string[]): void {
  if (!voiceOn() || lines.length === 0) return;
  stopSpeaking();
  const id = cueId;
  void (async () => {
    try {
      const ctx = audioContext(); // before any await: this may be inside the tap that unlocks audio
      const buffers = await Promise.all(lines.map(clip));
      if (id !== cueId) return;
      const gain = ctx.createGain();
      gain.connect(ctx.destination);
      let at = ctx.currentTime + 0.02;
      const sources = buffers.map((buffer) => {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(gain);
        source.start(at);
        at += buffer.duration + CLIP_GAP;
        return source;
      });
      current = { gain, sources };
      duckMusic(at - ctx.currentTime);
    } catch {
      if (id === cueId) speakOnDevice(lines.join(' '));
    }
  })();
}

export function stopSpeaking(): void {
  cueId++;
  if (synth?.speaking || synth?.pending) synth.cancel();
  if (!current) return;
  const t = audioContext().currentTime;
  current.gain.gain.setTargetAtTime(0, t, 0.015);
  for (const s of current.sources) s.stop(t + 0.08);
  current = null;
}

/**
 * Loads every clip ahead of time: the service worker keeps them for offline
 * sessions, and short ones stay decoded so the first "Siết" is on the beat.
 */
export async function prepareVoice(): Promise<void> {
  if (!voiceOn()) return;
  const lines = allLines();
  const voice = voiceName();
  // Short clips first: they are needed on time.
  lines.sort((a, b) => (clipSeconds(a, voice) ?? 0) - (clipSeconds(b, voice) ?? 0));
  for (let i = 0; i < lines.length && voice === voiceName(); i += 6) {
    await Promise.all(lines.slice(i, i + 6).map((l) => ((clipSeconds(l, voice) ?? SHORT_SECONDS) < SHORT_SECONDS ? clip(l) : fetch(clipUrl(l, voice))).catch(() => undefined)));
  }
}
