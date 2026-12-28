import { vi } from '../i18n/vi';

/** Shown while previewing a step other than the current one. */
export function SwitchNotice({ what, done, unit, onSwitch, onBack }: { what: string; done: number; unit: string; onSwitch: () => void; onBack: () => void }) {
  return (
    <div className="switch" role="status">
      <button type="button" className="btn btn-lg" onClick={onSwitch}>{vi.roadmap.switchTo(what)}</button>
      {done > 0 && <p className="muted small">{vi.roadmap.resetNote(done, unit)}</p>}
      <button type="button" className="link-btn" onClick={onBack}>{vi.roadmap.back}</button>
    </div>
  );
}
