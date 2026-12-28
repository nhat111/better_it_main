import type { GuideItem } from '../content/guides';
import { vi } from '../i18n/vi';
import { Icon } from './Icon';

export function Guide({ items }: { items: GuideItem[] }) {
  return (
    <section className="card guide-card" aria-labelledby="guide-h">
      <h2 id="guide-h" className="h2">
        {vi.common.guide}
      </h2>
      <div className="guide">
        {items.map((g) => (
          <details key={g.title}>
            <summary>{g.title}<Icon name="chevron" size={18} /></summary>
            {g.paragraphs?.map((p) => <p key={p}>{p}</p>)}
            {g.bullets && (
              <ul>
                {g.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}
          </details>
        ))}
      </div>
    </section>
  );
}
