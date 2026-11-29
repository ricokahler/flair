import { css } from 'flair';
import { t } from '../../theme';
import { Tag } from './Tag';

// This file imports Tag, so its styles come later and win.
const big = css`
  padding: ${t.space.md};
  text-transform: uppercase;
`;

export default function ParentOverride() {
  return (
    <div>
      <Tag data-testid="tag-plain">Plain</Tag>{' '}
      <Tag data-testid="tag-big" className={big}>Big</Tag>
    </div>
  );
}
