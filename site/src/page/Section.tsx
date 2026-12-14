import type { ReactNode } from 'react';
import { css } from 'flair';
import { crumb, display } from '../components/press';
import { t } from '../theme';

const lead = css`
  max-width: ${t.width.read};
  margin-top: ${t.space.lg};
  font-size: ${t.fontSize.lg};
  line-height: 1.55;
  text-wrap: pretty;
`;

/**
 * Text between demos: as wide as the page, so its left edge lines up with
 * theirs, with lines as long as the reading column.
 */
export const prose = css`
  max-width: ${t.width.wide};

  & > * { max-width: ${t.width.read}; }

  & p + p { margin-top: ${t.space.lg}; }
`;

const ruler = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${t.space.lg};
  padding-top: ${t.space.md};
  border-top: 2px solid ${t.color.edge};
`;

const title = css`
  margin-top: ${t.space.xl};
  font-size: ${t.fontSize.xxl};
`;

// The second line of a heading: what the section does, plainly.
const kicker = css`
  display: block;
  margin-top: ${t.space.md};
  font-family: ${t.font.sans};
  font-size: clamp(1.125rem, 1rem + 0.8vw, 1.5rem);
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.01em;
  text-transform: none;
`;

const head = css`
  margin-bottom: ${t.space.xxl};
`;

// The section declares its own background next to its text colors, so the
// contrast check measures the lead, links and inline code on the page.
// A jump to the section lands on its heading, just under the toolbar.
const section = css`
  padding: ${t.space.section} ${t.space.gutter} 0;
  scroll-margin-top: calc(-1 * ${t.space.section} + 8px);
  background: ${t.color.surface};
  color: ${t.color.text};

  & .${lead}, & .${kicker}, & .${ruler} { color: ${t.color.muted}; }
  & :is(.${lead}, .${prose}) a {
    color: ${t.color.accentText};
    text-underline-offset: 3px;
    &:hover { text-decoration-thickness: 2px; }
  }
  & :is(.${lead}, .${prose}) code {
    padding: 1px 5px;
    border-radius: ${t.radius.sm};
    background: ${t.color.accentSoft};
    color: ${t.color.accentText};
    font-family: ${t.font.mono};
    font-size: 0.875em;
  }
`;

export function Section({
  id,
  group,
  number,
  title: heading,
  kicker: line,
  lead: intro,
  children,
}: {
  id: string;
  /** The rail group the section sits in. */
  group: string;
  /** Its place in the page, such as "02". */
  number: string;
  title: string;
  kicker?: string;
  lead?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className={section} aria-labelledby={`${id}-title`}>
      <header className={head}>
        <p className={`${crumb} ${ruler}`}>
          <span>{group}</span>
          <span>{number}</span>
        </p>
        <h2 id={`${id}-title`} className={`${display} ${title}`}>
          {heading}
          {line && <span className={kicker}>{line}</span>}
        </h2>
        {intro && <p className={lead}>{intro}</p>}
      </header>
      {children}
    </section>
  );
}
