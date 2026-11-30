import { css } from 'flair';
import { greenAccent, t } from '../../theme';

const promo = css`
  padding: ${t.space.lg};
  border-radius: ${t.radius.md};
  background: ${t.color.accentSoft};
  color: ${t.color.text};
`;
const button = css`
  padding: ${t.space.sm} ${t.space.md};
  border: 0;
  border-radius: ${t.radius.md};
  background: ${t.color.accent};
  color: ${t.color.onAccent};
  &:hover { background: ${t.color.accentHover}; }
`;

function Promo({ testId, buttonId }: { testId: string; buttonId: string }) {
  return <article className={promo} data-testid={testId}>
    <p>Make more of every day with our special offer.</p>
    <button className={button} data-testid={buttonId}>Explore offer</button>
  </article>;
}

export default function PromoCards() {
  return <>
    <Promo testId="promo-default" buttonId="button-default" />
    <section className={greenAccent} data-testid="green">
      <Promo testId="promo-green" buttonId="button-green" />
    </section>
  </>;
}
