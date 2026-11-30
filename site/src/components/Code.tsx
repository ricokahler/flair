import type { CSSProperties, ReactNode } from 'react';
import { css } from 'flair';
import { t } from '../theme';

// Token colors are declared in the block's own rule, next to its
// background, so the contrast check measures each of them on `code`.
const block = css`
  margin: 0;
  padding: ${t.space.lg} ${t.space.xl};
  overflow: auto;
  background: ${t.color.code};
  color: ${t.color.text};
  font-family: ${t.font.mono};
  font-size: 13px;
  line-height: 1.65;
  tab-size: 2;

  & [data-token='comment'] { color: ${t.color.muted}; font-style: italic; }
  & [data-token='string'] { color: ${t.color.codeString}; }
  & [data-token='keyword'] { color: ${t.color.accentText}; }

  /* A band behind line --mark, which scrolls with the code. */
  &[data-mark] {
    background-image: linear-gradient(${t.color.accentSoft}, ${t.color.accentSoft});
    background-repeat: no-repeat;
    background-attachment: local;
    background-size: 100% 1.65em;
    background-position: 0 calc(${t.space.lg} + (var(--mark) - 1) * 1.65em);
  }
`;

// Comments, strings and keywords, in that order of precedence: enough to
// read TypeScript, CSS and a shell line at a glance. A shell comment is a #
// after a space, so a hex color is not one, and `from` is a keyword only
// before a module name, so `rgb(from ...)` is not one.
const pattern =
  /(\/\/.*|\/\*[\s\S]*?\*\/|(?<=\s)# .*)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")|(@import\b|\bfrom(?=\s*['"])|\b(?:css(?=`|\.global)|import|export|const|let|function|return|default|type|as|new|typeof|keyof)\b)/g;

const highlight = (source: string) => {
  const nodes: ReactNode[] = [];
  let last = 0;
  for (const match of source.matchAll(pattern)) {
    const kind = match[1] ? 'comment' : match[2] ? 'string' : 'keyword';
    nodes.push(
      source.slice(last, match.index),
      <span key={match.index} data-token={kind}>
        {match[0]}
      </span>,
    );
    last = match.index + match[0].length;
  }
  nodes.push(source.slice(last));
  return nodes;
};

export function Code({
  source,
  mark,
  className = '',
}: {
  source: string;
  /** A line to mark, counting from 1. */
  mark?: number;
  className?: string;
}) {
  return (
    <pre
      className={`${block} ${className}`}
      data-mark={mark ? '' : undefined}
      style={mark ? ({ '--mark': mark } as CSSProperties) : undefined}
    >
      <code>{highlight(source.trimEnd())}</code>
    </pre>
  );
}
