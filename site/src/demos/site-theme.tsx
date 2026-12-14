import { useId, useState, type CSSProperties } from 'react';
import { css } from 'flair';
import { t, picked, light, dark } from '../theme';
import { Button } from '../components/Button';

// The theme's palette.base. A color input needs the hex value, not the token.
const PINK = '#d6336c';

type Mode = 'light' | 'dark';

const page = css`
  display: grid;
  gap: ${t.space.xl};
  padding: ${t.space.xl};
  background: ${t.color.surface};
  color: ${t.color.text};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.lg};
`;

const header = css`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${t.space.lg};
  padding-bottom: ${t.space.lg};
  border-bottom: 1px solid ${t.color.border};
`;

const logo = css`
  margin-right: auto;
  font-size: ${t.fontSize.lg};
  font-weight: 700;
  color: ${t.color.accentText};
`;

const nav = css`
  display: flex;
  gap: ${t.space.lg};

  & a { color: ${t.color.muted}; text-decoration: none; }
  & a:hover { color: ${t.color.text}; }
`;

const controls = css`
  display: flex;
  align-items: center;
  gap: ${t.space.sm};
`;

const colorInput = css`
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.sm};
  background: none;
  cursor: pointer;

  &::-webkit-color-swatch-wrapper { padding: 3px; }
  &::-webkit-color-swatch { border: 0; border-radius: 3px; }
  &::-moz-color-swatch { border: 0; border-radius: 3px; }
`;

const hero = css`
  display: grid;
  justify-items: start;
  gap: ${t.space.md};
`;

const title = css`font-size: ${t.fontSize.xl}; font-weight: 700; line-height: 1.2;`;
const muted = css`color: ${t.color.muted};`;
const actions = css`display: flex; flex-wrap: wrap; gap: ${t.space.sm};`;

const codeBlock = css`
  padding: ${t.space.lg};
  overflow-x: auto;
  background: ${t.color.code};
  color: ${t.color.text};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.md};
  font-family: ${t.font.mono};
  font-size: ${t.fontSize.sm};
  line-height: 1.6;
`;

const comment = css`color: ${t.color.muted};`;
const property = css`color: ${t.color.accentText};`;

const card = css`
  display: grid;
  gap: ${t.space.md};
  padding: ${t.space.xl};
  background: ${t.color.raised};
  color: ${t.color.text};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.lg};
  box-shadow: 0 8px 24px ${t.color.shadow};
`;

const cardTitle = css`font-size: ${t.fontSize.lg}; font-weight: 600;`;
const label = css`font-size: ${t.fontSize.sm}; font-weight: 600;`;
const form = css`display: flex; flex-wrap: wrap; gap: ${t.space.sm};`;

const input = css`
  flex: 1 1 200px;
  min-width: 0;
  padding: ${t.space.sm} ${t.space.md};
  background: ${t.color.surface};
  color: ${t.color.text};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.md};

  &::placeholder { color: ${t.color.muted}; }
  &:focus {
    outline: none;
    border-color: ${t.color.accent};
    box-shadow: 0 0 0 3px ${t.color.ring};
  }
`;

export default function SiteTheme() {
  const [base, setBase] = useState(PINK);
  const [mode, setMode] = useState<Mode>('light');
  const emailId = useId();
  const [submitted, setSubmitted] = useState(false);

  return (
    // The base layer sits outside the scheme layer, so the scheme flips the base's colors.
    <div className={picked} style={{ '--base': base } as CSSProperties}>
      <div className={`${mode === 'dark' ? dark : light} ${page}`}>
        <header className={header}>
          <span className={logo}>Petal</span>
          <nav className={nav}>
            <a href="#system">Docs</a>
            <a href="#recipes">Recipes</a>
            <a href="#check">Contrast</a>
          </nav>
          <div className={controls}>
            <input
              type="color"
              className={colorInput}
              aria-label="Base color"
              value={base}
              onChange={(e) => setBase(e.currentTarget.value)}
            />
            {(['light', 'dark'] as const).map((m) => (
              <Button
                key={m}
                size="sm"
                variant={m === mode ? 'solid' : 'outline'}
                aria-pressed={m === mode}
                onClick={() => setMode(m)}
              >
                {m === 'light' ? 'Light' : 'Dark'}
              </Button>
            ))}
          </div>
        </header>

        <section className={hero}>
          <h1 className={title}>One color, a whole site</h1>
          <p className={muted}>
            Pick a base color and a scheme. Surfaces, text, borders, the accent,
            the focus ring and the code below are all worked out from those two
            choices.
          </p>
          <div className={actions}>
            <Button onClick={() => document.getElementById(emailId)?.focus()}>
              Try the form
            </Button>
            <Button variant="outline" onClick={() => setBase(PINK)}>
              Reset color
            </Button>
          </div>
        </section>

        <pre className={codeBlock}>
          <code>
            <span className={comment}>
              {'/* Everything else is derived. */'}
            </span>
            {'\n'}
            <span className={property}>--base</span>: {base};{'\n'}
            <span className={property}>color-scheme</span>: {mode};
          </code>
        </pre>

        <section className={card}>
          <h2 className={cardTitle}>Get the newsletter</h2>
          <p className={muted}>
            <span role="status">
              {submitted
                ? 'Demo complete. Nothing was sent.'
                : 'Try a sample address. This form stays in your browser.'}
            </span>
          </p>
          <label className={label} htmlFor={emailId}>
            Email
          </label>
          <form
            className={form}
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
          >
            <input
              id={emailId}
              className={input}
              type="email"
              required
              onChange={() => setSubmitted(false)}
              placeholder="you@example.com"
            />
            <Button type="submit">Subscribe</Button>
          </form>
        </section>
      </div>
    </div>
  );
}
