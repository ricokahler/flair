// SPEC 5: layer rules come before every block, even a block declared earlier.
import { css, theme } from 'flair';

const t = theme({ space: { md: '16px' } });

export const card = css`padding: ${t.space.md};`;
export const roomy = t.layer('roomy', { space: { md: '24px' } });
