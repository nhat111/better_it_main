import { vi } from '../i18n/vi';
import { previewAudio } from '../lib/device';
import { stopMusic } from '../lib/music';
import { prepareVoice, speak, stopSpeaking } from '../lib/speech';
import { update, useProgress } from '../storage/progress';
import type { VoiceName } from '../voice/clips';
import { Icon } from './Icon';

/** Plays the sample and loads the rest of the chosen voice. */
function tryVoice() {
  previewAudio(false);
  speak(vi.voice.sample);
  void prepareVoice();
}

/** Switches for the spoken guidance and the background music. */
export function AudioToggles() {
  const { prefs } = useProgress();
  const toggleVoice = () => {
    const voice = !prefs.voice;
    update((p) => ({ ...p, prefs: { ...p.prefs, voice } }));
    if (voice) tryVoice();
    else stopSpeaking();
  };
  const toggleMusic = () => {
    update((p) => ({ ...p, prefs: { ...p.prefs, music: !prefs.music } }));
    if (prefs.music) stopMusic();
    else previewAudio(true);
  };
  return (
    <div className="audio-toggles">
      <button type="button" aria-pressed={prefs.voice} onClick={toggleVoice}><Icon name="voice" size={20} />{vi.settings.voice}</button>
      <button type="button" aria-pressed={prefs.music} onClick={toggleMusic}><Icon name="music" size={20} />{vi.settings.music}</button>
    </div>
  );
}

/** Female or male voice; choosing one also turns the spoken guidance on, so it can be heard. */
export function VoicePicker() {
  const { prefs } = useProgress();
  const pick = (voiceName: VoiceName) => {
    update((p) => ({ ...p, prefs: { ...p.prefs, voice: true, voiceName } }));
    tryVoice();
  };
  return (
    <div className="row-between">
      <span>{vi.settings.voiceName}</span>
      <div className="segmented" role="group" aria-label={vi.settings.voiceName}>
        {(['female', 'male'] as const).map((n) => (
          <button key={n} aria-pressed={prefs.voiceName === n} onClick={() => pick(n)}>{vi.settings[n]}</button>
        ))}
      </div>
    </div>
  );
}
