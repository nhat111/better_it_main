import { useState } from 'react';
import { vi } from '../i18n/vi';
import { PLACEMENT, placementStage, STAGES } from '../programs/pullup';

/** Short yes/no check that suggests a starting stage to a new user. */
export function PlacementCheck({ onPick, onSkip }: { onPick: (stage: number) => void; onSkip: () => void }) {
  const [answers, setAnswers] = useState<boolean[]>([]);
  const stage = placementStage(answers);
  const t = vi.placement;
  const answer = (a: boolean) => setAnswers((prev) => [...prev, a]);

  return (
    <section className="card placement" aria-labelledby="place-h">
      <div className="eyebrow">{stage === null ? t.eyebrow(answers.length + 1, PLACEMENT.length) : t.resultEyebrow}</div>
      <div aria-live="polite" className="stack-xs">
        <h2 id="place-h" className="h2">{stage === null ? PLACEMENT[answers.length].question : `${stage + 1}. ${STAGES[stage].name}`}</h2>
        <p className="muted small">{stage === null ? t.help : t.resultHelp}</p>
      </div>
      <div className="row answers">
        {stage === null ? (
          <>
            <button type="button" className="btn" onClick={() => answer(true)}>{t.yes}</button>
            <button type="button" className="btn ghost" onClick={() => answer(false)}>{t.no}</button>
            <button type="button" className="link-btn" onClick={onSkip}>{t.skip}</button>
          </>
        ) : (
          <>
            <button type="button" className="btn" onClick={() => onPick(stage)}>{t.accept(stage + 1)}</button>
            <button type="button" className="link-btn" onClick={() => setAnswers([])}>{t.redo}</button>
          </>
        )}
      </div>
    </section>
  );
}
