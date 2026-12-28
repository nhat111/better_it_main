import { useSyncExternalStore } from 'react';
import { getProgress } from '../storage/progress';

// Spoken cues with the phone's own Vietnamese voice (Web Speech API). Opt-in
// from Settings; the beeps keep working with or without it.

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;

function vietnameseVoice(): SpeechSynthesisVoice | undefined {
  // Android reports "vi_VN", everything else "vi-VN".
  const all = synth?.getVoices().filter((v) => /^vi\b|^vi_/i.test(v.lang)) ?? [];
  return all.find((v) => v.localService) ?? all[0];
}

/** False when the phone has no Vietnamese voice (the list may load late). */
export function useHasVoice(): boolean {
  return useSyncExternalStore(
    (l) => {
      synth?.addEventListener?.('voiceschanged', l);
      return () => synth?.removeEventListener?.('voiceschanged', l);
    },
    () => vietnameseVoice() !== undefined,
  );
}

/** Slower than normal speech, so instructions can be followed while moving. */
const RATE = 0.85;

/** Whether cues will actually be heard. */
export const voiceOn = () => getProgress().prefs.voice && vietnameseVoice() !== undefined;

/**
 * iOS only lets a page speak after it has spoken once inside a tap, and most
 * cues come from timers, so the Start button says a silent word first.
 */
export function unlockSpeech(): void {
  if (!synth || !voiceOn()) return;
  const u = new SpeechSynthesisUtterance('a');
  u.volume = 0;
  synth.speak(u);
}

/** Says `text`, replacing whatever is being said, so a cue is never late. */
export function speak(text: string): void {
  if (!synth || !getProgress().prefs.voice) return;
  const voice = vietnameseVoice();
  if (!voice) return;
  try {
    if (synth.speaking || synth.pending) synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = 'vi-VN';
    u.rate = RATE;
    synth.speak(u);
  } catch {
    /* best effort */
  }
}

export function stopSpeaking(): void {
  synth?.cancel();
}
