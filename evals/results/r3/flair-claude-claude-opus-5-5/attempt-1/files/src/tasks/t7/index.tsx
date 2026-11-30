import { css } from 'flair';
import { t, green } from '../../theme';

const stack = css`
  display: flex;
  flex-direction: column;
  gap: ${t.space.md};
`;

const card = css`
  padding: ${t.space.lg};
  border-radius: ${t.radius.md};
  background: ${t.color.accentSoft};
  color: ${t.color.text};
`;

const sentence = css`
  margin: 0 0 ${t.space.md};
`;

const button = css`
  padding: ${t.space.sm} ${t.space.md};
  border: none;
  border-radius: ${t.radius.md};
  background: ${t.color.accent};
  color: ${t.color.onAccent};
  cursor: pointer;

  &:hover { background: ${t.color.accentHover}; }
`;

function Promo({ testId, buttonTestId }: { testId: string; buttonTestId: string }) {
  return (
    <div data-testid={testId} className={card}>
      <p className={sentence}>Get two months free when you pay yearly.</p>
      <button type="button" data-testid={buttonTestId} className={button}>
        Claim offer
      </button>
    </div>
  );
}

export default function PromoCards() {
  return (
    <div className={stack}>
      <Promo testId="promo-default" buttonTestId="button-default" />
      <section data-testid="green" className={green}>
        <Promo testId="promo-green" buttonTestId="button-green" />
      </section>
    </div>
  );
}
