import { css } from 'flair';
import { t } from '../../theme';
import { Tag } from './Tag';

const big = css`
  padding: ${t.space.md};
  text-transform: uppercase;
`;

const row = css`
  display: flex;
  align-items: center;
  gap: ${t.space.sm};
`;

export default function Tags() {
  return (
    <div className={row}>
      <Tag data-testid="tag-plain">Plain</Tag>
      <Tag data-testid="tag-big" className={big}>
        Big
      </Tag>
    </div>
  );
}
