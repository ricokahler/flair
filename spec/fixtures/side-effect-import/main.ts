// SPEC 6.4: a file imported only for its side effects still has its blocks
// emitted before the importer's.
import './panel';
import { css } from 'flair';

export const page = css`margin: 0 auto;`;
