// SPEC 4.2, 4.3: a block's text is emitted as written, with token references
// filled in. Nesting and media queries are native CSS.
import { css } from 'flair';
import { t } from './theme';

export const card = css`
  padding: ${t.space.md};

  &:hover {
    opacity: 0.8;
  }

  @media (width < 600px) {
    padding: ${t.space.sm};
  }
`;
