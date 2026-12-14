import type { ReactNode } from 'react';
import { css } from 'flair';
import { Code } from '../components/Code';
import { crumb, display } from '../components/press';
import { guides, type Guide } from '../guides';
import { t } from '../theme';

/** `code` in a paragraph, set as code. The guides' text is plain otherwise. */
const inline = (text: string) =>
  text
    .split(/(`[^`]+`)/g)
    .map((part, index): ReactNode =>
      part.startsWith('`') && part.endsWith('`') && part.length > 2 ? (
        <code key={index}>{part.slice(1, -1)}</code>
      ) : (
        part
      ),
    );

const paragraphs = (body: string) =>
  body
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph, index) => <p key={index}>{inline(paragraph)}</p>);

// ------------------------------------------------------------------ styles

const ruler = css`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: ${t.space.sm} ${t.space.lg};
  padding-top: ${t.space.md};
  border-top: 2px solid ${t.color.edge};

  & a {
    display: inline-flex;
    align-items: center;
    min-height: 32px;
    font-family: ${t.font.mono};
    font-size: ${t.fontSize.xs};
    font-weight: 700;
    letter-spacing: 0.06em;
    text-underline-offset: 3px;
  }
`;

const title = css`
  margin-top: ${t.space.xl};
  font-size: clamp(2.25rem, 1.4rem + 3.4vw, 4rem);
`;

const intro = css`
  max-width: ${t.width.read};
  margin-top: ${t.space.lg};
  font-size: ${t.fontSize.lg};
  line-height: 1.55;
  text-wrap: pretty;
`;

const index = css`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: ${t.space.xl} 0 0;
  padding: 0;
  list-style: none;

  & a {
    display: inline-flex;
    align-items: center;
    min-height: 36px;
    padding: 0 10px;
    border: 1.5px solid ${t.color.border};
    border-radius: ${t.radius.md};
    font-size: ${t.fontSize.sm};
    font-weight: 600;
    text-decoration: none;
    transition: translate 140ms ease, box-shadow 140ms ease, border-color 140ms;
  }
  & a:hover, & a:focus-visible {
    border-color: ${t.color.edge};
    box-shadow: 3px 3px 0 ${t.color.lift};
    translate: -1.5px -1.5px;
  }
`;

const text = css`
  display: grid;
  align-content: start;
  gap: ${t.space.md};
  min-width: 0;
  max-width: ${t.width.read};

  & h3 {
    font-size: ${t.fontSize.xl};
    font-weight: 800;
    line-height: 1.2;
    letter-spacing: -0.015em;
    text-wrap: balance;
  }
  & h3 a { color: inherit; text-decoration: none; }
  & h3 a:hover { text-decoration: underline; text-decoration-thickness: 2px; }
  & p { text-wrap: pretty; }
`;

const code = css`
  min-width: 0;
  border: 2px solid ${t.color.edge};
`;

const scroll = css`
  max-height: 620px;
`;

// Prose at the left, its code at the right on a wide screen; one column on
// a phone, the code after the text it shows.
const part = css`
  display: grid;
  gap: ${t.space.lg} ${t.space.xxl};
  padding: ${t.space.xxl} 0;
  border-top: 1.5px solid ${t.color.border};

  @media (width >= 1200px) {
    grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
    align-items: start;
  }
`;

const head = css`
  margin-bottom: ${t.space.lg};
`;

const guide = css`
  padding: ${t.space.section} ${t.space.gutter} 0;
  scroll-margin-top: calc(-1 * ${t.space.section} + 8px);
  background: ${t.color.surface};
  color: ${t.color.text};

  & .${intro}, & .${text} p, & .${ruler} { color: ${t.color.muted}; }
  & .${ruler} a, & .${index} a { color: ${t.color.text}; }
  & .${text} code {
    padding: 1px 5px;
    border-radius: ${t.radius.sm};
    background: ${t.color.accentSoft};
    color: ${t.color.accentText};
    font-family: ${t.font.mono};
    font-size: 0.875em;
  }
`;

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function GuideSection({ guide: g, number }: { guide: Guide; number: number }) {
  return (
    <section id={g.id} className={guide} aria-labelledby={`${g.id}-title`}>
      <header className={head}>
        <p className={`${crumb} ${ruler}`}>
          <span>
            Guide {String(number).padStart(2, '0')} of {guides.length}
          </span>
          <a href={`./${g.id}.md`}>This guide as Markdown</a>
        </p>
        <h2 id={`${g.id}-title`} className={`${display} ${title}`}>
          {g.title}
        </h2>
        <p className={intro}>{inline(g.intro)}</p>
        {g.sections.length > 2 && (
          <ul className={index} aria-label={`${g.title}: parts`}>
            {g.sections.map((s) => (
              <li key={s.title}>
                <a href={`#${g.id}-${slug(s.title)}`}>{s.title}</a>
              </li>
            ))}
          </ul>
        )}
      </header>
      {g.sections.map((s) => {
        const id = `${g.id}-${slug(s.title)}`;
        return (
          <article
            key={s.title}
            id={id}
            className={part}
            aria-labelledby={`${id}-title`}
          >
            <div className={text}>
              <h3 id={`${id}-title`}>
                <a href={`#${id}`}>{s.title}</a>
              </h3>
              {paragraphs(s.body)}
            </div>
            {s.code && (
              <div className={code}>
                <Code source={s.code} copy className={scroll} />
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}

export function Guides() {
  return (
    <>
      {guides.map((g, i) => (
        <GuideSection key={g.id} guide={g} number={i + 1} />
      ))}
    </>
  );
}
