import { useState } from 'react';
import { css } from 'flair';
import { t, sale, dark } from '../theme';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';

const area = css`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  align-items: start;
  gap: ${t.space.xl};
  padding: ${t.space.xl};
  background: ${t.color.raised};
  color: ${t.color.text};
  border: 2px solid ${t.color.accent};
  border-radius: ${t.radius.lg};
`;

const intro = css`
  display: grid;
  justify-items: start;
  gap: ${t.space.md};
`;

// Inside the sale area, the dark layer only flips the scheme: the accent stays red.
const panel = css`
  display: grid;
  justify-items: start;
  gap: ${t.space.md};
  padding: ${t.space.xl};
  background: ${t.color.surface};
  color: ${t.color.text};
  border-radius: ${t.radius.md};
`;

const title = css`font-size: ${t.fontSize.xl}; font-weight: 700; line-height: 1.2;`;
const subtitle = css`font-size: ${t.fontSize.lg}; font-weight: 600;`;
const muted = css`color: ${t.color.muted};`;
const actions = css`display: flex; flex-wrap: wrap; gap: ${t.space.sm};`;

export default function Sale() {
  const [active, setActive] = useState(true);
  const [member, setMember] = useState(false);
  const [info, setInfo] = useState(false);
  return (
    <section className={`${active ? sale : ''} ${area}`}>
      <div className={intro}>
        <Badge>{active ? 'Winter sale' : 'Regular price'}</Badge>
        <h3 className={title}>
          {active ? '30% off everything' : 'The usual collection'}
        </h3>
        <p className={muted}>
          Toggle the sale layer to change the accent in both panels.
        </p>
        <Button aria-pressed={active} onClick={() => setActive(!active)}>
          {active ? 'Remove sale layer' : 'Apply sale layer'}
        </Button>
      </div>

      <aside className={`${dark} ${panel}`}>
        <Badge>Members</Badge>
        <h4 className={subtitle}>
          {member ? 'Member discount applied' : 'An extra 10% tonight'}
        </h4>
        <p className={muted}>
          This panel stays dark when the outer accent changes.
        </p>
        <div className={actions}>
          <Button aria-pressed={member} onClick={() => setMember(!member)}>
            {member ? 'Remove discount' : 'Try discount'}
          </Button>
          <Button
            variant="ghost"
            aria-expanded={info}
            onClick={() => setInfo(!info)}
          >
            {info ? 'Less' : 'How it works'}
          </Button>
        </div>
        {info && (
          <p>
            The inner panel only sets the scheme. Its accent comes from the
            nearest layer that supplies one.
          </p>
        )}
      </aside>
    </section>
  );
}
