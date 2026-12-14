import { useState } from 'react';
import { css } from 'flair';
import { Action, action } from '../components/Action';
import actionSource from '../components/Action.tsx?raw';
import { Code } from '../components/Code';
import { chip, crumb } from '../components/press';
import { Tabs } from '../components/Tabs';
import { Tool, tool } from '../components/Tool';
import toolSource from '../components/Tool.tsx?raw';
import { t } from '../theme';
import { Section } from './Section';

type Choice<T extends string> = { name: string; values: readonly T[] };

// The options a visitor sees come from the same recipe they copy.
const { tone: tones, fill: fills, size: sizes } = action.variantKeys;

// ------------------------------------------------------------------ styles

const group = css`
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  border: 0;
  min-width: 0;

  & legend { margin-bottom: 6px; padding: 0; }
  & div { display: flex; flex-wrap: wrap; gap: 6px; }
`;

const controls = css`
  display: grid;
  align-content: start;
  gap: ${t.space.lg};
`;

// A dot grid, drawn with the border token, behind the live control.
const stage = css`
  display: grid;
  place-items: center;
  min-height: 220px;
  padding: ${t.space.xxl} ${t.space.lg};
  border: 2px solid ${t.color.edge};
  background-color: ${t.color.surface};
  background-image: radial-gradient(${t.color.border} 1.2px, transparent 1.6px);
  background-size: 18px 18px;
`;

const call = css`
  display: grid;
  gap: 4px;
  padding: ${t.space.md} ${t.space.lg};
  border: 2px solid ${t.color.edge};
  border-top: 0;
  background: ${t.color.code};
  color: ${t.color.text};
  font: 13px/1.5 ${t.font.mono};
  overflow-wrap: anywhere;

  & span { color: ${t.color.muted}; }
`;

const source = css`
  min-width: 0;
  overflow: hidden;
  border: 2px solid ${t.color.edge};
  background: ${t.color.code};
`;

const scroll = css`
  max-height: 560px;
`;

const lab = css`
  display: grid;
  gap: ${t.space.xl};
  padding-bottom: ${t.space.xxl};

  @media (width >= 1200px) {
    grid-template-columns: minmax(200px, 0.7fr) minmax(0, 1.1fr) minmax(0, 1.2fr);
    align-items: start;
  }
`;

const title = css`
  font-size: ${t.fontSize.xl};
  font-weight: 800;
  letter-spacing: -0.015em;
`;

const sub = css`
  margin-top: ${t.space.sm};
  max-width: ${t.width.read};
`;

const head = css`
  padding: ${t.space.xl} 0 ${t.space.lg};
  border-top: 1.5px solid ${t.color.border};
`;

// The toolbar's container: drag its corner to resize it.
const tools = css`
  container: tools / inline-size;
  display: flex;
  flex-wrap: wrap;
  gap: ${t.space.sm};
  width: 100%;
  min-width: 150px;
  max-width: 100%;
  padding: ${t.space.md};
  overflow: hidden;
  resize: horizontal;
  border: 2px dashed ${t.color.edge};
  background: ${t.color.surface};
`;

const width = css`
  font: 600 12px ${t.font.mono};
`;

const wrap = css`
  background: ${t.color.surface};
  color: ${t.color.text};

  & .${sub}, & .${group} legend, & .${width} { color: ${t.color.muted}; }
`;

function Options<T extends string>({
  choice,
  value,
  onChange,
}: {
  choice: Choice<T>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className={group}>
      <legend className={crumb}>{choice.name}</legend>
      <div role="radiogroup" aria-label={choice.name}>
        {choice.values.map((option, index) => (
          <button
            key={option}
            type="button"
            role="radio"
            className={chip}
            aria-checked={value === option}
            tabIndex={value === option ? 0 : -1}
            onKeyDown={(event) => {
              const { key } = event;
              const count = choice.values.length;
              let next: number;
              if (key === 'ArrowRight' || key === 'ArrowDown')
                next = (index + 1) % count;
              else if (key === 'ArrowLeft' || key === 'ArrowUp')
                next = (index + count - 1) % count;
              else if (key === 'Home') next = 0;
              else if (key === 'End') next = count - 1;
              else return;
              event.preventDefault();
              const group = event.currentTarget.parentElement!;
              group.querySelectorAll('button')[next]!.focus();
              onChange(choice.values[next]!);
            }}
            onClick={() => onChange(option)}
          >
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** A call written out with only the options that differ from the defaults. */
const written = (
  name: string,
  options: Record<string, unknown>,
  defaults: Record<string, unknown>,
) => {
  const parts = Object.entries(options)
    .filter(([key, value]) => value !== defaults[key])
    .map(
      ([key, value]) =>
        `${key}: ${typeof value === 'string' ? `'${value}'` : value}`,
    );
  return `${name}(${parts.length ? `{ ${parts.join(', ')} }` : ''})`;
};

function ActionLab() {
  const [tone, setTone] = useState(action.defaultVariants.tone ?? tones[0]!);
  const [fill, setFill] = useState(action.defaultVariants.fill ?? fills[0]!);
  const [size, setSize] = useState(action.defaultVariants.size ?? sizes[0]!);
  const [block, setBlock] = useState(false);
  const [pressed, setPressed] = useState(false);
  const options = { tone, fill, size, block };
  return (
    <div className={lab}>
      <div className={controls}>
        <Options
          choice={{ name: 'tone', values: tones }}
          value={tone}
          onChange={setTone}
        />
        <Options
          choice={{ name: 'fill', values: fills }}
          value={fill}
          onChange={setFill}
        />
        <Options
          choice={{ name: 'size', values: sizes }}
          value={size}
          onChange={setSize}
        />
        <Options
          choice={{ name: 'block', values: ['false', 'true'] as const }}
          value={String(block) as 'true' | 'false'}
          onChange={(value) => setBlock(value === 'true')}
        />
      </div>
      <div>
        <div className={stage}>
          <Action
            {...options}
            aria-pressed={pressed}
            onClick={() => setPressed(!pressed)}
          >
            {pressed ? 'Saved' : 'Save draft'}
          </Action>
        </div>
        <p className={call} aria-live="polite">
          <span>// hover it, tab to it, press it</span>
          {written('action', options, {
            block: false,
            ...action.defaultVariants,
          })}
          <span>→ "{action(options)}"</span>
        </p>
      </div>
      <div className={source}>
        <Tabs
          label="Recipe source"
          tabs={[
            {
              label: 'Action.tsx',
              content: <Code source={actionSource} copy className={scroll} />,
            },
          ]}
        />
      </div>
    </div>
  );
}

function ToolLab() {
  const [size, setSize] = useState(
    tool.defaultVariants.size ?? tool.variantKeys.size[0]!,
  );
  const [on, setOn] = useState<Record<string, boolean>>({ bold: true });
  const parts = tool({ size });
  const items = [
    { id: 'bold', glyph: 'B', label: 'Bold', key: '⌘B' },
    { id: 'italic', glyph: 'I', label: 'Italic', key: '⌘I' },
    { id: 'link', glyph: '↗', label: 'Link', key: '⌘K' },
  ];
  return (
    <div className={lab}>
      <div className={controls}>
        <Options
          choice={{ name: 'size', values: tool.variantKeys.size }}
          value={size}
          onChange={setSize}
        />
        <p className={width}>
          Drag the toolbar's corner. Under 420px a container query hides the
          labels: the icons stay, and their names stay for screen readers.
        </p>
      </div>
      <div>
        <div className={stage}>
          <div className={tools} role="group" aria-label="Formatting">
            {items.map((item) => (
              <Tool
                key={item.id}
                size={size}
                glyph={item.glyph}
                shortcut={item.key}
                aria-pressed={!!on[item.id]}
                onClick={() => setOn({ ...on, [item.id]: !on[item.id] })}
              >
                {item.label}
              </Tool>
            ))}
          </div>
        </div>
        <p className={call} aria-live="polite">
          {written('tool', { size }, tool.defaultVariants)}
          <span>→ {JSON.stringify(parts, null, 1).replace(/\n\s*/g, ' ')}</span>
        </p>
      </div>
      <div className={source}>
        <Tabs
          label="Slot recipe source"
          tabs={[
            {
              label: 'Tool.tsx',
              content: <Code source={toolSource} copy className={scroll} />,
            },
          ]}
        />
      </div>
    </div>
  );
}

export function RecipeLab() {
  return (
    <Section
      id="recipe-lab"
      group="Try it live"
      number="04"
      title="Recipe lab"
      kicker="Choose classes by variant. Keep states in CSS."
      lead="Pick a variant and watch the call and its result change. These controls read the options from the recipe itself. Hover, focus and pressed states stay in CSS."
    >
      <div className={wrap}>
        <header className={head}>
          <h3 className={title}>recipe: one element</h3>
          <p className={sub}>
            Tone is a layer, so every fill is checked in every tone. Large and
            solid adds a compound class.
          </p>
        </header>
        <ActionLab />
        <header className={head}>
          <h3 className={title}>slotRecipe: one control, several parts</h3>
          <p className={sub}>
            One call returns a class for the root, the icon, the label and the
            shortcut, so they change size together.
          </p>
        </header>
        <ToolLab />
      </div>
    </Section>
  );
}
