import { css } from 'flair';
import type { ReactNode } from 'react';
import { dark, sale, t } from '../../theme';

const button = css`
  background: ${t.color.brand};
  color: ${t.color.onBrand};
  padding: ${t.space.sm} ${t.space.md};
  border-radius: ${t.radius.md};
  border: 0;

  &:hover { background: ${t.color.brandHover}; }
`;

const panel = css`
  background: ${t.color.surface};
  color: ${t.color.text};
  padding: ${t.space.md};
`;

function Button({ testId, children }: { testId: string; children: ReactNode }) {
  return (
    <button className={button} data-testid={testId} type="button">
      {children}
    </button>
  );
}

export default function ThemedSubtree() {
  return (
    <>
      <Button testId="btn-default">Browse plans</Button>
      <section className={sale} data-testid="sale">
        <Button testId="btn-sale">Shop the sale</Button>
        <div className={`${dark} ${panel}`} data-testid="dark-panel">
          <Button testId="btn-nested">View featured deal</Button>
        </div>
      </section>
      <Button testId="btn-after">See all plans</Button>
    </>
  );
}
