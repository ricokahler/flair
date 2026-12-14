import { useRef, type CSSProperties, type ReactNode } from 'react';
import { css } from 'flair';
import { t } from '../theme';
import { CopyButton } from './Copy';

// Token colors are declared in the block's own rule, next to its
// background, so the contrast check measures each of them on `code`.
const block = css`
  --top: ${t.space.lg};
  margin: 0;
  padding: var(--top) ${t.space.xl} ${t.space.lg};
  overflow: auto;
  background: ${t.color.code};
  color: ${t.color.text};
  font-family: ${t.font.mono};
  font-size: 13px;
  line-height: 1.65;
  scrollbar-width: thin;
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
    background-position: 0 calc(var(--top) + (var(--mark) - 1) * 1.65em);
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

// The copy button sits in the block's top right corner and stays there
// while the code scrolls sideways.
const wrap = css`
  position: relative;
  min-width: 0;
`;

const corner = css`
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 1;
`;

// Room above the first line for the copy button.
const roomy = css`
  --top: 52px;
`;

export function Code({
  source,
  mark,
  copy = false,
  className = '',
}: {
  source: string;
  /** A line to mark, counting from 1. */
  mark?: number;
  /** Show a button that copies the source. */
  copy?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLPreElement>(null);
  const pre = (
    <pre
      ref={ref}
      className={`${block} ${copy ? roomy : ''} ${className}`}
      data-mark={mark ? '' : undefined}
      style={mark ? ({ '--mark': mark } as CSSProperties) : undefined}
      tabIndex={0}
    >
      <code>{highlight(source.trimEnd())}</code>
    </pre>
  );
  if (!copy) return pre;
  return (
    <div className={wrap}>
      {pre}
      <CopyButton
        className={corner}
        text={source.trimEnd()}
        target={() => ref.current}
      />
    </div>
  );
}
