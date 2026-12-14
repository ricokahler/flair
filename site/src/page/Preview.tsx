import { useState } from 'react';
import { css } from 'flair';
import { button } from '../components/Button';
import { crumb } from '../components/press';
import { dark, light, studio, t } from '../theme';

// A small product screen on the site's own tokens, under a scheme layer:
// Compare a single interaction in both schemes, even in a narrow pane.

const top = css`
  display: flex;
  align-items: center;
  gap: ${t.space.sm};
  padding-bottom: ${t.space.md};
  border-bottom: 1px solid ${t.color.border};
  font-weight: 750;
`;

const dot = css`
  width: 14px;
  height: 14px;
  border-radius: ${t.radius.full};
  background: ${t.color.accent};
  box-shadow: 4px 4px 0 ${t.color.accentSoft};
`;

const scheme = css`
  margin-left: auto;
`;

const badge = css`
  justify-self: start;
  padding: 2px ${t.space.sm};
  border-radius: ${t.radius.sm};
  background: ${t.color.accentSoft};
  color: ${t.color.accentText};
  font-size: ${t.fontSize.xs};
  font-weight: 750;
  letter-spacing: 0.04em;
  text-transform: uppercase;
`;

const heading = css`
  font-size: 1.375rem;
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.02em;
`;

const note = css`
  font-size: ${t.fontSize.sm};
  line-height: 1.5;
`;

const meter = css`
  display: grid;
  gap: 6px;
  font-size: ${t.fontSize.xs};
  font-weight: 650;
`;

const bar = css`
  height: 10px;
  border-radius: ${t.radius.full};
  background: ${t.color.accentSoft};
  overflow: hidden;

  & > i { display: block; width: var(--reserved); height: 100%; background: ${t.color.accent}; }
`;

const row = css`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${t.space.sm};
`;

const more = css`
  font-size: ${t.fontSize.sm};
  font-weight: 700;
  text-underline-offset: 3px;
`;

// A switch: a real checkbox, drawn as a track and a knob.
const toggle = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${t.space.md};
  padding: ${t.space.md} 0 0;
  border-top: 1px solid ${t.color.border};
  font-size: ${t.fontSize.sm};
  font-weight: 650;
  cursor: pointer;

  & input {
    appearance: none;
    flex: none;
    position: relative;
    width: 44px;
    height: 26px;
    margin: 0;
    border-radius: ${t.radius.full};
    background: ${t.color.border};
    cursor: pointer;
    transition: background-color 160ms;
  }
  & input::after {
    content: '';
    position: absolute;
    top: 3px;
    left: 3px;
    width: 20px;
    height: 20px;
    border-radius: ${t.radius.full};
    background: ${t.color.surface};
    transition: translate 160ms;
  }
  & input:checked { background: ${t.color.accent}; }
  & input:checked::after { translate: 18px 0; }
  & input:focus-visible { outline: 3px solid ${t.color.ring}; outline-offset: 2px; }
`;

const alert = css`
  font-size: ${t.fontSize.sm};
  font-weight: 650;
`;

const pane = css`
  display: grid;
  align-content: start;
  gap: ${t.space.md};
  min-width: 0;
  padding: ${t.space.lg} ${t.space.lg} ${t.space.xl};
  border: 2px solid ${t.color.edge};
  background: ${t.color.surface};
  color: ${t.color.text};

  & .${note}, & .${meter}, & .${scheme} { color: ${t.color.muted}; }
  & button:disabled { opacity: 0.55; cursor: default; }
  & .${more} { color: ${t.color.accentText}; }
  & .${alert} { color: ${t.color.dangerText}; }
`;

const panes = css`
  display: grid;
  gap: ${t.space.md};

  @container (width >= 620px) { grid-template-columns: 1fr 1fr; }
`;

const frame = css`
  container-type: inline-size;
`;

const stock = 8;
const limit = 3;

export function Preview() {
  const [count, setCount] = useState(0);
  const [express, setExpress] = useState(false);
  const reserved = stock - limit + count;
  const description =
    count === limit
      ? 'All eight reserved. Remove one to try again.'
      : limit - count + ' left in this edition.';

  return (
    <div className={`${studio} ${frame}`}>
      <div className={panes}>
        {(['light', 'dark'] as const).map((mode) => (
          <section
            key={mode}
            className={`${mode === 'light' ? light : dark} ${pane}`}
            aria-label={mode + ' store demo'}
          >
            <div className={top}>
              <span className={dot} />
              Northwind Market
              <span className={`${crumb} ${scheme}`}>{mode}</span>
            </div>
            <span className={badge}>Limited edition</span>
            <p className={heading}>Spring print collection</p>
            <p className={note}>
              Three signed prints on cotton paper.{' '}
              {express ? 'Ships tomorrow.' : 'Ships in 5 days.'}
            </p>
            <div className={meter}>
              <span>
                {reserved} of {stock} sets reserved
              </span>
              <span
                className={bar}
                style={
                  {
                    '--reserved': (100 * reserved) / stock + '%',
                  } as React.CSSProperties
                }
              >
                <i />
              </span>
            </div>
            <div className={row}>
              <button
                type="button"
                className={button('solid', 'md')}
                disabled={count === limit}
                onClick={() => setCount(count + 1)}
              >
                Add to bag
              </button>
              <button
                type="button"
                className={button('outline', 'md')}
                disabled={!count}
                onClick={() => setCount(count - 1)}
              >
                Remove
              </button>
            </div>
            <label className={toggle}>
              Express shipping
              <input
                type="checkbox"
                role="switch"
                checked={express}
                onChange={(event) => setExpress(event.currentTarget.checked)}
              />
            </label>
            <p
              className={alert}
              aria-live={mode === 'light' ? 'polite' : 'off'}
            >
              {count} in bag. {description}
            </p>
            <a className={more} href="#check">
              Contrast report
            </a>
          </section>
        ))}
      </div>
    </div>
  );
}
