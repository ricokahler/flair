// SPEC 4.3: a block can name the class of another block in the same file.
import { css } from 'flair';

export const title = css`font-weight: 600;`;

export const card = css`
  padding: 16px;

  &:hover .${title} {
    text-decoration: underline;
  }
`;
