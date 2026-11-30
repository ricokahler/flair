import { css } from 'flair';
import { darkPanel, sale, t } from '../../theme';

const buttonStyle = css`
  background: ${t.color.brand};
  color: ${t.color.onBrand};
  &:hover { background: ${t.color.brandHover}; }
`;
const panel = css`background: ${t.color.surface}; color: ${t.color.text};`;

function Button({ testId }: { testId: string }) {
  return <button className={buttonStyle} data-testid={testId}>Continue</button>;
}

export default function ThemeSubtree() {
  return <>
    <Button testId="btn-default" />
    <section className={sale} data-testid="sale">
      <Button testId="btn-sale" />
      <div className={`${darkPanel} ${panel}`} data-testid="dark-panel">
        <Button testId="btn-nested" />
      </div>
    </section>
    <Button testId="btn-after" />
  </>;
}
