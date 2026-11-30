import type { ReactNode } from 'react';
import { css } from 'flair';
import { Code } from '../components/Code';
import { Tabs } from '../components/Tabs';
import { t } from '../theme';

/** A source file shown next to a demo: its name and its text, imported with `?raw`. */
export type File = { name: string; source: string };

const head = css`
  margin-bottom: ${t.space.xl};

  & > * { max-width: ${t.width.read}; }
`;

const number = css`
  font-family: ${t.font.mono};
  font-size: ${t.fontSize.sm};
`;

const title = css`
  margin-top: ${t.space.xs};
  font-size: ${t.fontSize.xl};
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.015em;
`;

const text = css`
  margin-top: ${t.space.sm};
  text-wrap: pretty;
`;

const demo = css`
  max-width: ${t.width.wide};
  margin: 0 auto;
  scroll-margin-top: 72px;
  background: ${t.color.surface};
  color: ${t.color.text};

  & .${number}, & .${text} { color: ${t.color.muted}; }
  & + & { margin-top: ${t.space.section}; }
`;

const frame = css`
  display: grid;
  overflow: hidden;
  border: 1px solid ${t.color.border};
  border-radius: ${t.radius.lg};
  background: ${t.color.surface};

  @media (width >= 1100px) {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
  }
`;

// A dot grid, drawn with the border token, behind the result.
const result = css`
  display: grid;
  place-items: center;
  min-height: 240px;
  padding: ${t.space.xxl} ${t.space.lg};
  background-image: radial-gradient(${t.color.border} 1px, transparent 1.5px);
  background-size: 20px 20px;

  /* A demo wider than the pane scrolls inside itself. */
  & > * { max-width: 100%; }

  @media (width >= 600px) { padding: ${t.space.xxl}; }
`;

const files = css`
  border-top: 1px solid ${t.color.border};
  background: ${t.color.code};

  @media (width >= 1100px) {
    border-top: 0;
    border-left: 1px solid ${t.color.border};
  }
`;

// One column at every width, the result above the code and as wide as the
// frame, for a demo that needs the room.
const stacked = css`
  & > .${result} { justify-items: stretch; }

  @media (width >= 1100px) {
    grid-template-columns: minmax(0, 1fr);

    & > .${files} {
      border-top: 1px solid ${t.color.border};
      border-left: 0;
    }
  }
`;

// Demo.tsx imports Code, so this class beats Code's own rule.
const scroll = css`
  max-height: 560px;
`;

export function Demo({
  id,
  index,
  title: heading,
  children,
  files: sources,
  result: shown,
  stack = false,
}: {
  id: string;
  /** Its number in a list of demos. */
  index?: number;
  title: string;
  /** What the demo shows, in a sentence or two. */
  children: ReactNode;
  files: File[];
  result: ReactNode;
  /** The result above the code, also on a wide screen. */
  stack?: boolean;
}) {
  return (
    <article id={id} className={demo} aria-labelledby={`${id}-title`}>
      <header className={head}>
        {index && (
          <span className={number}>{String(index).padStart(2, '0')}</span>
        )}
        <h3 id={`${id}-title`} className={title}>
          {heading}
        </h3>
        <p className={text}>{children}</p>
      </header>
      <div className={`${frame} ${stack ? stacked : ''}`}>
        <div className={result}>{shown}</div>
        <Tabs
          className={files}
          label={`${heading}: source files`}
          tabs={sources.map(({ name, source }) => ({
            label: name,
            content: <Code source={source} className={scroll} />,
          }))}
        />
      </div>
    </article>
  );
}
