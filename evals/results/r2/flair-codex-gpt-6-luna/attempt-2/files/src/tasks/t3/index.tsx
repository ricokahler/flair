import { css } from 'flair';
import { t } from '../../theme';
import { Tag } from './Tag';

const big = css`padding: ${t.space.md}; text-transform: uppercase;`;

export default function ParentOverride() {
  return <div>
    <Tag testId="tag-plain">Plain tag</Tag>
    <Tag testId="tag-big" className={big}>Big tag</Tag>
  </div>;
}
