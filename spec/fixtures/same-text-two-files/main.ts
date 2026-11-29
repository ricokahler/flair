// SPEC 5: a site in another file with the same text is still its own class.
import { css } from 'flair';
import { panel } from './panel';

const roomy = css`padding: 8px;`;

export const page = `${panel} ${roomy}`;
