import { css } from 'flair';
import { dark, sale, t } from '../../theme';

const layout = css`
  display: grid;
  justify-items: start;
  gap: ${t.space.md};
  padding: ${t.space.md};
`;

const saleSection = css`
  display: grid;
  justify-items: start;
  gap: ${t.space.sm};
`;

const darkPanel = css`
  padding: ${t.space.md};
  border-radius: ${t.radius.md};
  background: ${t.color.surface};
  color: ${t.color.text};
`;

const button = css`
  padding: ${t.space.sm} ${t.space.md};
  border: 0;
  border-radius: ${t.radius.md};
  background: ${t.color.brand};
  color: ${t.color.onBrand};

  &:hover {
    background: ${t.color.brandHover};
  }
`;

function Button({ testId, children }: { testId: string; children: string }) {
  return <button className={button} data-testid={testId} type="button">{children}</button>;
}

export default function ThemedButtons() {
  return (
    <div className={layout}>
      <Button testId="btn-default">Standard offer</Button>
      <section className={`${saleSection} ${sale}`} data-testid="sale">
        <Button testId="btn-sale">Sale offer</Button>
        <div className={`${darkPanel} ${dark}`} data-testid="dark-panel">
          <Button testId="btn-nested">Sale offer in dark mode</Button>
        </div>
      </section>
      <Button testId="btn-after">Standard offer</Button>
    </div>
  );
}
