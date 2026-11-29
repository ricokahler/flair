import type { ComponentProps } from 'react';
import { css } from 'flair';
import { dark, sale, t } from '../../theme';

const button = css`
  padding: ${t.space.sm} ${t.space.md};
  border: none;
  border-radius: ${t.radius.md};
  background: ${t.color.brand};
  color: ${t.color.onBrand};
  cursor: pointer;

  &:hover {
    background: ${t.color.brandHover};
  }
`;

const section = css`
  display: grid;
  justify-items: start;
  gap: ${t.space.md};
  margin-block: ${t.space.md};
`;

const panel = css`
  padding: ${t.space.md};
  border-radius: ${t.radius.md};
  background: ${t.color.surface};
  color: ${t.color.text};
`;

function Button(props: Omit<ComponentProps<'button'>, 'className'>) {
  return <button type="button" {...props} className={button} />;
}

export default function ThemedSubtree() {
  return (
    <>
      <Button data-testid="btn-default">Default</Button>
      <section data-testid="sale" className={`${sale} ${section}`}>
        <Button data-testid="btn-sale">Sale</Button>
        <div data-testid="dark-panel" className={`${dark} ${panel}`}>
          <Button data-testid="btn-nested">Nested</Button>
        </div>
      </section>
      <Button data-testid="btn-after">After</Button>
    </>
  );
}
