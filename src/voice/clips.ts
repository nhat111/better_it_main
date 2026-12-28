import clips from './clips.json';

// Index of the pre-made voice clips: voice → key of the text → length in seconds.
// Written by `npm run tts`.

export type VoiceName = 'female' | 'male';

const index: Record<VoiceName, Record<string, number>> = clips;

/** Silence between two lines of one cue. */
export const CLIP_GAP = 0.35;

/** Stable 53-bit hash (cyrb53) of the text, as 14 hex digits. Same as in KoDevTalk; changing it orphans every clip. */
export function clipKey(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}

export const clipUrl = (line: string, voice: VoiceName) => `/audio/voice/${voice}/${clipKey(line)}.mp3`;

/** Length of the clip for `line`; undefined when it has none. */
export const clipSeconds = (line: string, voice: VoiceName): number | undefined => index[voice][clipKey(line)];

/** How long a cue takes to say. A line without a clip is estimated from its syllables. */
export function cueSeconds(lines: readonly string[], voice: VoiceName): number {
  return lines.reduce((a, l) => a + (clipSeconds(l, voice) ?? l.split(/\s+/).length / 2.5) + CLIP_GAP, 0);
}
