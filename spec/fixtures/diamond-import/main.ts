// SPEC 6.4: a file imported twice is emitted once, before both importers.
import { css } from 'flair';
import { panel } from './panel';
import { sidebar } from './sidebar';

const layout = css`display: flex;`;

export const page = [layout, panel, sidebar];
