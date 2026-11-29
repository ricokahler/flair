// SPEC 4.4, 4.5: global at-rules go in css.global, and blocks use them by name.
import { css } from 'flair';

css.global`
  @keyframes spin {
    to {
      rotate: 1turn;
    }
  }
`;

export const spinner = css`animation: spin 1s linear infinite;`;
