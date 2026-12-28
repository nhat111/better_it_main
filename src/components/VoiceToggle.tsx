import { vi } from '../i18n/vi';
import { speak, stopSpeaking, useHasVoice } from '../lib/speech';
import { update, useProgress } from '../storage/progress';

/** Switches the spoken guidance; explains itself only when the phone has no Vietnamese voice. */
export function VoiceToggle() {
  const { prefs } = useProgress();
  const hasVoice = useHasVoice();
  const set = (voice: boolean) => {
    update((p) => ({ ...p, prefs: { ...p.prefs, voice } }));
    if (voice) speak(vi.voice.sample);
    else stopSpeaking();
  };
  return (
    <div className="stack-xs">
      <div className="row-between">
        <span>{vi.settings.voice}</span>
        <div className="segmented" role="group" aria-label={vi.settings.voice}>
          <button type="button" aria-pressed={prefs.voice && hasVoice} disabled={!hasVoice} onClick={() => set(true)}>{vi.settings.soundOn}</button>
          <button type="button" aria-pressed={!prefs.voice || !hasVoice} onClick={() => set(false)}>{vi.settings.soundOff}</button>
        </div>
      </div>
      {!hasVoice && <p className="muted small">{vi.settings.voiceMissing}</p>}
    </div>
  );
}
