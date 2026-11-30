import { css } from 'flair';
import { t } from '../../theme';
import { Tag } from './Tag';

const row = css`
  display: flex;
  align-items: center;
  gap: ${t.space.sm};
`;

const big = css`
  padding: ${t.space.md};
  text-transform: uppercase;
`;

export default function ParentOverride() {
  return (
    <div className={row}>
      <Tag data-testid="tag-plain">New</Tag>
      <Tag data-testid="tag-big" className={big}>Featured</Tag>
    </div>
  );
}
