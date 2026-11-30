import { css } from 'flair';
import { t, light, dark } from '../theme';

// A block is static, so each token gets its own swatch block.
const fill = {
  surface: css`background: ${t.color.surface};`,
  raised: css`background: ${t.color.raised};`,
  text: css`background: ${t.color.text};`,
  muted: css`background: ${t.color.muted};`,
  border: css`background: ${t.color.border};`,
  accent: css`background: ${t.color.accent};`,
  accentHover: css`background: ${t.color.accentHover};`,
  accentSoft: css`background: ${t.color.accentSoft};`,
  onAccent: css`background: ${t.color.onAccent};`,
  danger: css`background: ${t.color.danger};`,
  success: css`background: ${t.color.success};`,
};

type Token = keyof typeof fill;
const tokens = Object.keys(fill) as Token[];

const layout = css`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: ${t.space.lg};
`;

const panel = css`
  display: grid;
  gap: ${t.space.lg};
  padding: ${t.space.xl};
  background: ${t.color.surface};
  color: ${t.color.text};
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.lg};
`;

const heading = css`font-size: ${t.fontSize.md}; font-weight: 600;`;

const grid = css`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  gap: ${t.space.lg} ${t.space.md};
  margin: 0;
  padding: 0;
  list-style: none;
`;

const item = css`display: grid; gap: ${t.space.xs}; min-width: 0;`;

const swatch = css`
  height: 56px;
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.md};
`;

const name = css`font-size: ${t.fontSize.sm}; font-weight: 600;`;

const variable = css`
  font-family: ${t.font.mono};
  font-size: ${t.fontSize.xs};
  color: ${t.color.muted};
  overflow-wrap: anywhere;
`;

function Swatches({ title, scheme }: { title: string; scheme: string }) {
  return (
    <section className={`${scheme} ${panel}`}>
      <h3 className={heading}>{title}</h3>
      <ul className={grid}>
        {tokens.map((token) => (
          <li key={token} className={item}>
            <span className={`${swatch} ${fill[token]}`} />
            <span className={name}>{token}</span>
            <code className={variable}>{t.color[token]}</code>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Palette() {
  return (
    <div className={layout}>
      <Swatches title="Light" scheme={light} />
      <Swatches title="Dark" scheme={dark} />
    </div>
  );
}
