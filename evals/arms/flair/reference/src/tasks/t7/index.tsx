import { css } from 'flair';
import { green, t } from '../../theme';

const card = css`
  margin-bottom: ${t.space.md};
  padding: ${t.space.md};
  border-radius: ${t.radius.md};
  background: ${t.color.accentSoft};
  color: ${t.color.text};
`;

const button = css`
  padding: ${t.space.sm} ${t.space.md};
  border: none;
  border-radius: ${t.radius.md};
  background: ${t.color.accent};
  color: ${t.color.onAccent};
  font: inherit;

  &:hover { background: ${t.color.accentHover}; }
`;

function Promo({ place }: { place: string }) {
  return (
    <div data-testid={`promo-${place}`} className={card}>
      <p>Two months free when you pay yearly.</p>
      <button data-testid={`button-${place}`} className={button}>
        Upgrade
      </button>
    </div>
  );
}

export default function PromoCards() {
  return (
    <>
      <Promo place="default" />
      <section data-testid="green" className={green}>
        <Promo place="green" />
      </section>
    </>
  );
}
