import { css } from 'flair';
import { dark, sale, t } from '../../theme';

const button = css`
  padding: ${t.space.sm} ${t.space.md};
  border: 0;
  border-radius: ${t.radius.md};
  background: ${t.color.brand};
  color: ${t.color.onBrand};
  &:hover { background: ${t.color.brandHover}; }
`;
const section = css`display: grid; gap: ${t.space.md}; padding: ${t.space.md};`;
const panel = css`
  padding: ${t.space.md};
  background: ${t.color.surface};
  color: ${t.color.text};
`;

function Button({ testId }: { testId: string }) {
  return <button className={button} data-testid={testId}>Continue</button>;
}

export default function ThemeSubtree() {
  return <div className={section}>
    <Button testId="btn-default" />
    <section className={`${sale} ${section}`} data-testid="sale">
      <Button testId="btn-sale" />
      <aside className={`${dark} ${panel}`} data-testid="dark-panel">
        <Button testId="btn-nested" />
      </aside>
    </section>
    <Button testId="btn-after" />
  </div>;
}
