// SPEC 4.1: a block's text is its raw source, so CSS escapes survive.
import { css } from 'flair';

export const quote = css`
  &::before { content: "\201C"; }
  &::after { content: "\201D"; }
`;
