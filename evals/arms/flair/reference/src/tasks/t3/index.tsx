import { css } from 'flair';
import { t } from '../../theme';
import { Tag } from './Tag';

const big = css`
  padding: ${t.space.md};
  text-transform: uppercase;
`;

export default function ParentOverride() {
  return (
    <>
      <Tag data-testid="tag-plain">Plain</Tag>{' '}
      <Tag data-testid="tag-big" className={big}>
        Big
      </Tag>
    </>
  );
}
