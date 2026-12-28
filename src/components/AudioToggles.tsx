import { vi } from '../i18n/vi';
import { previewAudio } from '../lib/device';
import { stopMusic } from '../lib/music';
import { prepareVoice, speak, stopSpeaking } from '../lib/speech';
import { update, useProgress } from '../storage/progress';
import { Icon } from './Icon';

/** Switches for the spoken guidance and the background music. */
export function AudioToggles() {
  const { prefs } = useProgress();
  const toggleVoice = () => {
    const voice = !prefs.voice;
    update((p) => ({ ...p, prefs: { ...p.prefs, voice } }));
    if (voice) {
      previewAudio(false);
      speak(vi.voice.sample);
      void prepareVoice();
    } else stopSpeaking();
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
