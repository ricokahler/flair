import type { ReactNode } from 'react';
import { css } from 'flair';
import { t } from '../theme';

const lead = css`
  margin-top: ${t.space.lg};
  font-size: ${t.fontSize.lg};
  line-height: 1.5;
  text-wrap: pretty;
`;

/**
 * Text between demos: as wide as the page, so its left edge lines up with
 * theirs, with lines as long as the reading column.
 */
export const prose = css`
  max-width: ${t.width.wide};
  margin: 0 auto;

  & > * { max-width: ${t.width.read}; }

  & p + p { margin-top: ${t.space.lg}; }
`;

const eyebrow = css`
  margin-bottom: ${t.space.md};
  font-family: ${t.font.mono};
  font-size: ${t.fontSize.sm};
  font-weight: 600;
  letter-spacing: 0.02em;
`;

// The section declares its own background next to its text colors, so the
// contrast check measures the lead, links and inline code on the page.
const section = css`
  padding: ${t.space.section} ${t.space.lg} 0;
  background: ${t.color.surface};
  color: ${t.color.text};
  scroll-margin-top: 64px;

  & .${lead} { color: ${t.color.muted}; }
  & .${eyebrow} { color: ${t.color.accentText}; }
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

const head = css`
  max-width: ${t.width.wide};
  margin: 0 auto ${t.space.xxl};

  & > * { max-width: ${t.width.read}; }
`;

const title = css`
  font-size: ${t.fontSize.xxl};
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.025em;
  text-wrap: balance;
`;

export function Section({
  id,
  eyebrow: label,
  title: heading,
  lead: intro,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  lead: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className={section} aria-labelledby={`${id}-title`}>
      <header className={head}>
        <p className={eyebrow}>{label}</p>
        <h2 id={`${id}-title`} className={title}>
          {heading}
        </h2>
        <p className={lead}>{intro}</p>
      </header>
      {children}
    </section>
  );
}
