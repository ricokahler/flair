import { css } from 'flair';
import { t } from '../../theme';
import { Tag } from './Tag';

const tags = css`
  display: flex;
  align-items: center;
  gap: ${t.space.sm};
`;

const big = css`
  padding: ${t.space.md};
  text-transform: uppercase;
`;

export default function Tags() {
  return (
    <div className={tags}>
      <Tag data-testid="tag-plain">Standard</Tag>
      <Tag className={big} data-testid="tag-big">Featured</Tag>
    </div>
  );
}
