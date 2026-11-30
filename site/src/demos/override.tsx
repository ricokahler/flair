import { css } from 'flair';
import { t } from '../theme';
import { Button } from '../components/Button';

// This file imports Button, so its styles come after Button's: `roomy` wins.
const roomy = css`padding: ${t.space.lg} ${t.space.xxl};`;

const row = css`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${t.space.md};
`;

export default function Override() {
  return (
    <div className={row}>
      <Button>Own padding</Button>
      <Button className={roomy}>Roomy from the parent</Button>
    </div>
  );
}
