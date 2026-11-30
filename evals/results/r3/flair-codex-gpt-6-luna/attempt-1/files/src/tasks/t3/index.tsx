import { css } from 'flair';
import { t } from '../../theme';
import { Tag } from './Tag';

const big = css`padding: ${t.space.md}; text-transform: uppercase;`;

export default function TagExamples() {
  return <div>
    <Tag>Plain tag</Tag>
    <Tag className={big}>Big tag</Tag>
  </div>;
}
