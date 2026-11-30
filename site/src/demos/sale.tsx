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
  return (
    <section className={`${sale} ${area}`}>
      <div className={intro}>
        <Badge>Winter sale</Badge>
        <h3 className={title}>30% off everything</h3>
        <p className={muted}>
          The button, its hover, the badge and the border all come from one red
          accent.
        </p>
        <Button>Shop the sale</Button>
      </div>

      <aside className={`${dark} ${panel}`}>
        <Badge>Members</Badge>
        <h4 className={subtitle}>An extra 10% tonight</h4>
        <p className={muted}>Dark and red at once: both layers apply.</p>
        <div className={actions}>
          <Button>Join free</Button>
          <Button variant="ghost">Learn more</Button>
        </div>
      </aside>
    </section>
  );
}
