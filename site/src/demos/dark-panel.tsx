import { useState } from 'react';
import { css } from 'flair';
import { t, light, dark } from '../theme';
import { Button } from '../components/Button';

const section = css`
  display: grid;
  gap: ${t.space.lg};
  padding: ${t.space.xl};
  background: ${t.color.surface};
  color: ${t.color.text};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.lg};
`;

// A layer changes tokens, not properties: the panel paints its own colors.
const panel = css`
  display: grid;
  justify-items: start;
  gap: ${t.space.sm};
  padding: ${t.space.xl};
  background: ${t.color.raised};
  color: ${t.color.text};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.md};
`;

const title = css`font-size: ${t.fontSize.lg}; font-weight: 600;`;
const muted = css`color: ${t.color.muted};`;

export default function DarkPanel() {
  const [show, setShow] = useState(false);
  return (
    <section className={`${light} ${section}`}>
      <div>
        <h3 className={title}>A light section</h3>
        <p className={muted}>
          This section is light, whatever the system setting.
        </p>
      </div>

      <aside className={`${dark} ${panel}`}>
        <h4 className={title}>An always-dark panel</h4>
        <p className={muted}>Every token in here takes its dark value.</p>
        <Button aria-expanded={show} onClick={() => setShow(!show)}>
          {show ? 'Hide CSS' : 'Show CSS'}
        </Button>
        {show && <code>.dark {'{ color-scheme: dark; }'}</code>}
      </aside>
    </section>
  );
}
