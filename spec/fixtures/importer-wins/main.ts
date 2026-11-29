// SPEC 5, 6.4: a file's blocks come after the blocks of every file it imports,
// directly or not, so a class an importer passes down wins.
import { css } from 'flair';
import { panel } from './panel';

const wide = css`padding: 16px;`;

export const page = `${panel} ${wide}`;
