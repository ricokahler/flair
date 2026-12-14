// The site's shared marks, from the same family as color2k.com: controls sit
// flat and lift onto a hard shadow in your color on hover and focus, swatches
// have cut corners, headings are set in Anton.

import { css } from 'flair';
import { t } from '../theme';

/** A control that lifts off the page onto a flat shadow in your color. */
export const lift = css`
  transition:
    translate 140ms cubic-bezier(0.2, 0.8, 0.2, 1),
    box-shadow 140ms cubic-bezier(0.2, 0.8, 0.2, 1),
    background-color 140ms,
    border-color 140ms;

  &:hover, &:focus-visible {
    border-color: ${t.color.edge};
    box-shadow: 4px 4px 0 ${t.color.lift};
    translate: -2px -2px;
  }
  &:focus-visible { outline: 0; }
  &:active { box-shadow: 0 0 0 ${t.color.lift}; translate: 1px 1px; }
`;

/** The cut corners of a swatch, a strip of swatches or a plate. */
export const cut = css`
  clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);
`;

/** A small square toggle: a preset, a variant, a scheme. */
export const chip = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-width: 44px;
  min-height: 44px;
  padding: 0 12px;
  border: 1.5px solid ${t.color.border};
  border-radius: ${t.radius.md};
  background: ${t.color.surface};
  color: ${t.color.text};
  font-size: ${t.fontSize.sm};
  font-weight: 650;
  text-decoration: none;
  white-space: nowrap;

  &[aria-pressed='true'], &[aria-current='true'], &[aria-checked='true'] {
    border-color: ${t.color.text};
    background: ${t.color.text};
    color: ${t.color.surface};
  }
`;

/** The display face: Anton, in capitals, tight. */
export const display = css`
  font-family: ${t.font.display};
  font-weight: 400;
  line-height: 0.95;
  letter-spacing: 0.005em;
  text-transform: uppercase;
  text-wrap: balance;
`;

/** The small label above a heading: where a section sits in the page. */
export const crumb = css`
  font-family: ${t.font.mono};
  font-size: ${t.fontSize.xs};
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
`;

/** Hidden, still read by a screen reader. */
export const hidden = css`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;
