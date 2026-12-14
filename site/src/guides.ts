export type GuideSection = {
  title: string;
  body: string;
  code?: string;
};

export type Guide = {
  id: string;
  title: string;
  intro: string;
  sections: GuideSection[];
};

export const guides: Guide[] = [
  {
    id: 'system',
    title: 'How Flair works',
    intro:
      'Flair is a build-time style system built on four concepts: themes, layers, blocks, and recipes. You write real CSS in tagged templates next to your components, a Rust compiler extracts one static stylesheet and verifies color contrast across every layer and color scheme, and your app ships plain class names.',
    sections: [
      {
        title: 'Four concepts to learn',
        body: 'A theme declares design tokens as CSS custom properties and returns typed variable references. A layer overrides a subset of tokens for one subtree and automatically re-declares every token that depends on them. A block is a css tagged template that returns a class name. A recipe selects those block classes by variant, optionally across named slots.\n\nEverything else stays standard CSS. Pseudo-classes, media queries, container queries, and cascade behavior keep their browser names instead of learning a parallel JavaScript syntax.',
        code: `import { theme, css, darken, readableColor } from 'flair';

export const t = theme({
  colorScheme: 'light dark',
  color: {
    surface: 'light-dark(#ffffff, #111318)',
    text: 'light-dark(#18181b, #ececf1)',
    brand: '#5b5bd6',
    brandHover: darken('{color.brand}', 0.08),
    onBrand: readableColor('{color.brand}'),
  },
  space: { sm: '8px', md: '16px', lg: '24px' },
  radius: { md: '8px' },
});

export const sale = t.layer('sale', { color: { brand: '#d13438' } });

const card = css\`
  padding: \${t.space.lg};
  border-radius: \${t.radius.md};
  background: \${t.color.surface};
  color: \${t.color.text};
\`;`,
      },
      {
        title: 'Tokens become CSS variables',
        body: 'Every token leaf maps to a CSS custom property built by joining its path with hyphens and splitting camelCase segments: color.brand becomes --color-brand, color.brandHover becomes --color-brand-hover, and space.2 becomes --space-2. Reading t.color.brandHover evaluates to var(--color-brand-hover).\n\nTwo top-level keys are special. colorScheme sets the CSS color-scheme property on :root rather than declaring a variable, and layer is reserved for t.layer().',
        code: `/* Emitted on :root by theme() */
:root {
  color-scheme: light dark;
  --color-surface: light-dark(#ffffff, #111318);
  --color-text: light-dark(#18181b, #ececf1);
  --color-brand: #5b5bd6;
  --color-brand-hover: hsla(240, 60%, 52%, 1);
  --color-on-brand: #fff;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --radius-md: 8px;
}`,
      },
      {
        title: 'Build-time compilation and flair/static',
        body: 'During a build, the compiler analyzes your source files without executing JavaScript. It replaces every css block with its deterministic class name, strips css.global calls, replaces static color calls inside theme() with resolved color strings, and rewrites imports from flair to flair/static.\n\nA compiled app ships no CSS text and injects no style tags at run time. All that remains in the bundle are the token reference strings and any optional helpers you actually import, such as recipe, slotRecipe, or themeVars.',
        code: `// Source
import { css } from 'flair';
import { t } from './theme';

const badge = css\`
  padding: \${t.space.sm};
  background: \${t.color.brand};
  color: \${t.color.onBrand};
\`;

// After compiler rewrite (line numbers preserved)
import { css } from 'flair/static';
import { t } from './theme';

const badge = ("fww8z5twh"



);`,
      },
      {
        title: 'The importer wins',
        body: 'Flair never alters selector specificity. Instead, the stylesheet is emitted in three ordered sections: theme rules, layer rules, then blocks and global CSS ordered by the module import graph. Every file appears after every file it imports.\n\nBecause later rules of equal specificity win in CSS, a class passed from a parent component to a child component reliably overrides the child component without !important or style merging. Components simply accept className and append it last.',
        code: `// PricingCard.tsx (imports Button)
import { css } from 'flair';
import { Button } from './Button';
import { t } from './theme';

const wide = css\`
  width: 100%;
  padding-inline: \${t.space.lg};
\`;

export function PricingCard() {
  return <Button className={wide}>Start trial</Button>;
}`,
      },
    ],
  },
  {
    id: 'get-started',
    title: 'Get started',
    intro:
      'Flair 1.0 lives on master and is not published to npm yet. The flair package currently on npm is 0.3, so set up Flair 1.0 by building and packing packages/flair into a local tarball, wiring one build plugin, and adding one @import line to your CSS entry.',
    sections: [
      {
        title: 'Build and install the local tarball',
        body: 'To try Flair 1.0 in your own project, clone the repository, compile the Rust compiler to WebAssembly (requires Rust with the wasm32-unknown-unknown target), build packages/flair, and pack it into a .tgz archive. The packed tarball includes the compiled runtime, static entry, build plugins, CLI, compiler.wasm, and llms.txt.\n\nInstall that tarball in your application with pnpm, npm, or yarn instead of installing flair from the npm registry.',
        code: `# 1. Build and pack Flair 1.0 from a checkout
git clone https://github.com/ricokahler/flair.git
cd flair
pnpm install
sh scripts/build-wasm.sh
pnpm --filter flair build
pnpm --filter flair pack --pack-destination /tmp

# 2. Install the tarball in your app
cd /path/to/your-app
pnpm add /tmp/flair-1.0.0-alpha.0.tgz`,
      },
      {
        title: 'Add a build plugin and CSS entry',
        body: 'Every build integration has two parts: register the Flair plugin for your bundler, and add @import "flair"; to the CSS file your application already imports first. The plugin rewrites source files and replaces that @import with the generated stylesheet.\n\nFlair ships plugins for Vite (including React and SvelteKit), Next.js (webpack and Turbopack via withFlair), esbuild, and a standalone webpack/Rspack/Turbopack loader at flair/loader.',
        code: `/* src/index.css (or app/globals.css in Next.js) */
@import "flair";

// vite.config.ts
import react from '@vitejs/plugin-react';
import flair from 'flair/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [flair(), react()],
});

// next.config.mjs
import { withFlair } from 'flair/next';

export default withFlair({});`,
      },
      {
        title: 'Declare a theme and your first block',
        body: 'Create a single theme file with your color scheme, palette, semantic colors, and scale tokens. Import that theme in your components, interpolate tokens into top-level css blocks, and apply the returned class names to your markup.\n\nPaint the document surface and text once in css.global so light and dark color schemes reach the page background immediately.',
        code: `// src/theme.ts
import { theme, css, darken, readableColor } from 'flair';

export const t = theme({
  colorScheme: 'light dark',
  color: {
    surface: 'light-dark(#ffffff, #111318)',
    text: 'light-dark(#18181b, #ececf1)',
    accent: '#3b5bdb',
    accentHover: darken('{color.accent}', 0.08),
    onAccent: readableColor('{color.accent}'),
  },
  space: { sm: '8px', md: '16px', lg: '24px' },
  radius: { md: '8px' },
});

css.global\`
  body {
    margin: 0;
    background: \${t.color.surface};
    color: \${t.color.text};
  }
\`;

// src/ActionButton.tsx
import { css } from 'flair';
import { t } from './theme';

const action = css\`
  padding: \${t.space.sm} \${t.space.md};
  border: 0;
  border-radius: \${t.radius.md};
  background: \${t.color.accent};
  color: \${t.color.onAccent};

  &:hover { background: \${t.color.accentHover}; }
\`;

export function ActionButton({ label }: { label: string }) {
  return <button type="button" className={action}>{label}</button>;
}`,
      },
      {
        title: 'Run checks or skip the build step',
        body: 'The build plugins fail on compiler errors automatically, and the CLI lets you run checks, inspect your token manifest, or emit a standalone CSS file from any script or CI job.\n\nFor quick browser prototypes without a bundler plugin, importing flair directly runs the reference runtime, which emits the same theme, layer, and block rules into a single style element with data-flair and needs no @import "flair"; line.',
        code: `npx flair check          # verify tokens, raw colors, and contrast in every layer
npx flair check --json   # structured diagnostics with spans and autofixes
npx flair manifest --md  # print tokens and layers as Markdown
npx flair build -o flair.css --watch`,
      },
    ],
  },
  {
    id: 'dynamic-colors',
    title: 'Dynamic colors',
    intro:
      'Flair uses color2k as its color system. Choose a small palette of base colors and derive every hover, soft surface, muted text, and foreground contrast color from them instead of hand-picking hex codes.',
    sections: [
      {
        title: 'Fourteen token-aware color functions',
        body: 'Flair re-exports all of color2k from both flair and flair/static. Fourteen color-transforming functions also accept tokens as inputs: mix, darken, lighten, saturate, desaturate, adjustHue, complement, invert, transparentize, opacify, readableColor, toHex, toRgba, and toHsla.\n\nInside theme() and t.layer(), pass tokens as brace references such as {color.accent} or as t.color.accent in layers and blocks. Inside a css block, pass token references directly, such as transparentize(t.color.accent, 0.5). Amounts run from 0 to 1, and degrees for adjustHue are numbers.',
        code: `import {
  theme,
  mix,
  darken,
  lighten,
  transparentize,
  readableColor,
} from 'flair';

export const t = theme({
  colorScheme: 'light dark',
  palette: {
    base: '#d6336c',
    white: '#ffffff',
    black: '#000000',
  },
  color: {
    paper: mix('{palette.base}', '{palette.white}', 0.94),
    ink: mix('{palette.base}', '{palette.black}', 0.85),
    surface: 'light-dark({color.paper}, {color.ink})',
    raised: lighten('{color.surface}', 0.04),
    text: 'light-dark({color.ink}, {color.paper})',
    muted: mix('{color.text}', '{color.surface}', 0.35),
    border: mix('{color.text}', '{color.surface}', 0.85),
    accent: '{palette.base}',
    accentHover: darken('{color.accent}', 0.08),
    accentSoft: mix('{color.accent}', '{color.surface}', 0.88),
    accentText: mix('{color.accent}', '{color.text}', 0.35),
    onAccent: readableColor('{color.accent}'),
    ring: transparentize('{color.accent}', 0.55),
  },
});`,
      },
      {
        title: 'Precomputed on :root, live CSS under layers',
        body: 'When every input to a color call is statically known in theme(), the compiler runs color2k math at build time in both light and dark schemes and writes plain colors to :root. For example, mix of a light-dark text and surface pair becomes light-dark(rgba(...), rgba(...)) with zero browser math.\n\nInside a layer or a block, where an enclosing layer or runtime variable may override an input on any element, Flair emits the equivalent CSS formula using color-mix() and CSS relative color syntax. The browser computes the exact derived shade from the live variable with zero JavaScript color math in your app.',
        code: `/* In :root (resolved at build time) */
--color-accent-hover: hsla(339, 67%, 44%, 1);
--color-on-accent: #fff;

/* In .picked (live CSS formulas computed by the browser) */
.picked {
  --palette-base--pin: var(--base);
  --palette-base: var(--palette-base--pin);
  --color-accent: var(--color-accent--pin, var(--palette-base));
  --color-accent-hover: var(
    --color-accent-hover--pin,
    hsl(from rgb(from var(--color-accent) r g b / alpha) h s clamp(0, l - 100 * 0.08, 100) / alpha)
  );
  --color-on-accent: var(
    --color-on-accent--pin,
    color(from var(--color-accent) srgb-linear
      clamp(0, (0.179 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 1000000000, 1)
      clamp(0, (0.179 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 1000000000, 1)
      clamp(0, (0.179 - (0.2126 * r + 0.7152 * g + 0.0722 * b)) * 1000000000, 1) / 1)
  );
}`,
      },
      {
        title: 'Personalize an entire interface from one color',
        body: 'Derive paper, ink, accent, hover, soft tint, and text-on-accent from one palette token, then declare a layer that points that palette token at a runtime CSS variable. Applying the layer class and setting the variable on html or a section recolors the entire interface in both light and dark modes.\n\nBecause readableColor() compiles to a luminance threshold in srgb-linear space, button labels switch between #fff and #000 automatically for whatever color a visitor picks.',
        code: `// src/theme.ts
export const picked = t.layer('picked', {
  palette: { base: 'var(--base)' },
});

// src/App.tsx
export function ThemedShell({ base, children }: { base?: string; children: React.ReactNode }) {
  return (
    <div
      className={base ? picked : undefined}
      style={base ? ({ '--base': base } as React.CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}`,
      },
      {
        title: 'Dark mode and forced scheme subtrees',
        body: 'Set colorScheme to light dark in your theme so pages follow the system preference automatically. Declare two one-line layers to force light or dark mode either on html for a user toggle or on an individual panel.\n\nRemember that a layer changes token variables, not element CSS properties. A dark panel inside a light page still needs a block that applies background and color from those tokens.',
        code: `// src/theme.ts
export const light = t.layer('light', { colorScheme: 'light' });
export const dark = t.layer('dark', { colorScheme: 'dark' });

// src/DarkCallout.tsx
import { css } from 'flair';
import { dark, t } from './theme';

const panel = css\`
  padding: \${t.space.lg};
  border-radius: \${t.radius.md};
  background: \${t.color.surface};
  color: \${t.color.text};
\`;

export function DarkCallout({ children }: { children: React.ReactNode }) {
  return <aside className={\`\${dark} \${panel}\`}>{children}</aside>;
}`,
      },
    ],
  },
  {
    id: 'scoped-runtime',
    title: 'Layers and scoped runtime',
    intro:
      'Flair scopes theme changes and runtime inputs through ordinary DOM classes and CSS custom properties. There is no React context provider, no style injection on state changes, and no global mutation required to theme a single subtree.',
    sections: [
      {
        title: 'Composable layers without providers',
        body: 'Every t.layer(name, overrides) call emits one CSS class rule. Each directly overridden token sets an internal pin variable (--token--pin), and every transitively affected token is re-declared with var(--token--pin, formula) so it yields to any pin already set on an ancestor or alongside it on the same element.\n\nThat pin mechanism guarantees layers compose in any nesting order. Putting a dark panel inside a sale section keeps the sale accent while switching surfaces, muted text, and soft tints to dark mode.',
        code: `// Both layers compose whether nested or on the same element
<section className={sale}>
  <aside className={\`\${dark} \${panel}\`}>
    {/* Dark surface and text, still using the sale accent and its derived hover */}
    <Button>Redeem offer</Button>
  </aside>
</section>`,
      },
      {
        title: 'Typed inline overrides with themeVars',
        body: 'Both flair and flair/static export themeVars(t, overrides), a small typed helper that turns a partial token tree into a fresh CSS custom property map such as { "--color-brand": value } that works directly as a React style prop without a cast and needs no document on the server. TypeScript checks every path against your theme, undefined entries are skipped, and unknown paths throw at run time.\n\nSetting a token directly with themeVars updates that variable on the element and its descendants, which works directly for leaf tokens such as spacing, radius, or un-derived colors. Because :root precomputes derived tokens to static values at build time, pair themeVars with a layer pointing at a runtime input variable whenever derived tokens must recompute.',
        code: `import { theme, themeVars, darken, readableColor } from 'flair';

export const t = theme({
  input: { brand: '#5b5bd6' },
  color: {
    brand: '{input.brand}',
    brandHover: darken('{color.brand}', 0.08),
    onBrand: readableColor('{color.brand}'),
  },
  space: { pad: '16px' },
});

// Layer points color.brand at the runtime input variable so brandHover and onBrand re-derive
export const branded = t.layer('branded', {
  color: { brand: 'var(--input-brand)' },
});

export function TenantCard({ brand, children }: { brand: string; children: React.ReactNode }) {
  return (
    <section
      className={branded}
      style={themeVars(t, { input: { brand }, space: { pad: '20px' } })}
    >
      {children}
    </section>
  );
}`,
      },
      {
        title: 'Non-color runtime values',
        body: 'Blocks are strictly static: you cannot interpolate props, state, or local variables into a css template. Pass dynamic layout measurements, progress percentages, or coordinates through an inline CSS custom property and read it with var() inside the block.\n\nWhen a value is itself data being displayed, such as a color swatch previewing a token or user hex string, assign it directly in the element style attribute.',
        code: `import { css } from 'flair';
import { t } from './theme';

const track = css\`
  height: 8px;
  border-radius: \${t.radius.full};
  background: \${t.color.accentSoft};
  overflow: hidden;
\`;

const fill = css\`
  height: 100%;
  width: var(--progress, 0%);
  background: \${t.color.accent};
  transition: width 150ms ease;
\`;

export function ProgressBar({ percent }: { percent: number }) {
  return (
    <div className={track}>
      <div
        className={fill}
        style={{ '--progress': \`\${percent}%\` } as React.CSSProperties}
      />
    </div>
  );
}`,
      },
      {
        title: 'Incremental adoption inside an existing app',
        body: 'You do not need to rewrite an entire application theme to adopt Flair. Start with one isolated surface such as an embedded toolbar: keep the host app color math, storage, and window layout policy, supply its resolved colors as CSS custom properties on the container, map a named Flair layer to those host variables, and let Flair derive hover and foreground colors inside that subtree.\n\nIf the host app already owns global resets or Tailwind utilities, wrap Flair output in a cascade layer via the cascadeLayer option so both systems stay predictable.',
        code: `// Map one Flair layer to variables your host app already computes
export const hostSurface = t.layer('host-surface', {
  color: {
    surface: 'var(--host-bg)',
    text: 'var(--host-fg)',
    accent: 'var(--host-accent)',
  },
});

// Mount inside an existing page without touching :root or host styles
<div className={hostSurface}>
  <Toolbar />
</div>`,
      },
    ],
  },
  {
    id: 'recipes',
    title: 'Recipes and multi-part controls',
    intro:
      'For a two-option toggle, a plain object of blocks is enough. When a control grows multiple variants, compound combinations, or several coordinated parts, Flair exports recipe, slotRecipe, and VariantProps from both flair and flair/static.',
    sections: [
      {
        title: 'Single-element variants with recipe',
        body: 'recipe({ base, variants, defaultVariants, compoundVariants }) takes compiled class strings and returns a pure selector function (options?) => string. It performs no DOM reads and no style injection, and bundlers tree-shake it out completely when unused.\n\nEvery css block must stay at module top level as a const or inside a top-level object literal so the compiler can extract it without raising F009. Pass those top-level class references into recipe(), and extract the component prop type with VariantProps.',
        code: `import { css, recipe, type VariantProps } from 'flair';
import { t } from './theme';

const base = css\`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: \${t.space.sm};
  border: 1px solid transparent;
  border-radius: \${t.radius.md};
  font-weight: 600;
  cursor: pointer;
\`;

const tone = {
  solid: css\`
    background: \${t.color.accent};
    color: \${t.color.onAccent};
    &:hover { background: \${t.color.accentHover}; }
  \`,
  outline: css\`
    border-color: \${t.color.border};
    background: \${t.color.surface};
    color: \${t.color.text};
    &:hover { background: \${t.color.accentSoft}; }
  \`,
};

const size = {
  sm: css\`padding: \${t.space.xs} \${t.space.md}; font-size: \${t.fontSize.sm};\`,
  md: css\`padding: \${t.space.sm} \${t.space.lg}; font-size: \${t.fontSize.md};\`,
};

const compactSolid = css\`letter-spacing: 0.01em;\`;

export const button = recipe({
  base,
  variants: { tone, size },
  defaultVariants: { tone: 'solid', size: 'md' },
  compoundVariants: [
    { when: { tone: 'solid', size: 'sm' }, className: compactSolid },
  ],
});

export type ButtonVariants = VariantProps<typeof button>;`,
      },
      {
        title: 'Multi-part components with slotRecipe',
        body: 'Controls such as toolbars, cards, tabs, and icon buttons often need one variant choice to style several child elements at once. slotRecipe replaces parallel class lookup tables with a single definition.\n\nList the named slots in slots, provide per-slot base and variant class maps, and add optional compoundVariants whose className is a partial slot map. Calling the returned function returns an object mapping every slot name to its combined class string.',
        code: `import { css, slotRecipe, type VariantProps } from 'flair';
import { t } from './theme';

const rootBase = css\`
  display: inline-flex;
  align-items: center;
  gap: \${t.space.sm};
  border: 1px solid \${t.color.border};
  border-radius: \${t.radius.md};
  background: \${t.color.surface};
  color: \${t.color.text};
\`;
const iconBase = css\`display: inline-flex; flex-shrink: 0;\`;
const labelBase = css\`font-weight: 600; white-space: nowrap;\`;

const smRoot = css\`padding: \${t.space.xs} \${t.space.sm};\`;
const smIcon = css\`width: 14px; height: 14px;\`;
const smLabel = css\`font-size: \${t.fontSize.xs};\`;

const mdRoot = css\`padding: \${t.space.sm} \${t.space.md};\`;
const mdIcon = css\`width: 18px; height: 18px;\`;
const mdLabel = css\`font-size: \${t.fontSize.sm};\`;

const activeRoot = css\`
  border-color: \${t.color.accent};
  background: \${t.color.accentSoft};
  color: \${t.color.accentText};
\`;
const activeIcon = css\`color: \${t.color.accentText};\`;
const compactActiveRoot = css\`border-width: 2px;\`;

export const toolButton = slotRecipe({
  slots: ['root', 'icon', 'label'],
  base: { root: rootBase, icon: iconBase, label: labelBase },
  variants: {
    size: {
      sm: { root: smRoot, icon: smIcon, label: smLabel },
      md: { root: mdRoot, icon: mdIcon, label: mdLabel },
    },
    tone: {
      neutral: {},
      active: { root: activeRoot, icon: activeIcon },
    },
  },
  defaultVariants: { size: 'md', tone: 'neutral' },
  compoundVariants: [
    { when: { size: 'sm', tone: 'active' }, className: { root: compactActiveRoot } },
  ],
});

export type ToolButtonVariants = VariantProps<typeof toolButton>;`,
      },
      {
        title: 'Composing recipes with caller overrides',
        body: 'Both recipe and slotRecipe accept an optional className in their options object and append it last, preserving Flair import-graph precedence automatically. In slotRecipe, passing a string className adds it to the first slot (the root), while passing a slot map such as { label: extra } adds classes to specific slots.\n\nVariantProps omits className so you can intersect it cleanly with your component props. Pass null for any variant to suppress even its default, and keep interaction states such as :hover, :focus-visible, :disabled, and [aria-pressed="true"] in the CSS blocks rather than duplicating them as JavaScript variants.',
        code: `type ToolButtonProps = ToolButtonVariants & {
  icon: React.ReactNode;
  label: string;
  pressed?: boolean;
  className?: string;
  onClick?: () => void;
};

export function ToolButton({
  size,
  tone,
  icon,
  label,
  pressed,
  className,
  onClick,
}: ToolButtonProps) {
  const slots = toolButton({ size, tone, className });
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={slots.root}
      onClick={onClick}
    >
      <span className={slots.icon} aria-hidden="true">{icon}</span>
      <span className={slots.label}>{label}</span>
    </button>
  );
}`,
      },
    ],
  },
  {
    id: 'states-and-responsive',
    title: 'Responsive and interactive states',
    intro:
      'Flair passes block contents through as native CSS nesting without parsing or inventing proprietary pseudo-syntax. Focus rings, pressed states, pointer interactions, media queries, and container queries live right inside the block.',
    sections: [
      {
        title: 'Keyboard, pointer, and ARIA states',
        body: 'Style interaction and accessibility states directly with native selectors: &:hover, &:active, &:focus-visible, &:disabled, and attribute selectors such as &[aria-pressed="true"] or &[aria-expanded="true"].\n\nWhen a state changes both color and background inside a nested rule, or inherits one side from the enclosing block, flair check verifies the resulting contrast ratio across every layer and color scheme too.',
        code: `import { css } from 'flair';
import { t } from './theme';

const toggle = css\`
  padding: \${t.space.sm} \${t.space.md};
  border: 1px solid \${t.color.border};
  border-radius: \${t.radius.md};
  background: \${t.color.surface};
  color: \${t.color.text};

  &:hover:not(:disabled) {
    background: \${t.color.accentSoft};
  }

  &:focus-visible {
    outline: 2px solid \${t.color.accent};
    outline-offset: 2px;
  }

  &[aria-pressed='true'] {
    border-color: \${t.color.accent};
    background: \${t.color.accent};
    color: \${t.color.onAccent};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
\`;`,
      },
      {
        title: 'Media queries and user preferences',
        body: 'Write standard @media rules inside any block, including range syntax such as @media (width >= 860px) and preference queries such as @media (prefers-reduced-motion: reduce).\n\nBecause each block emits one scoped rule with native nesting, responsive adjustments stay next to the base declaration instead of scattering across breakpoints in a separate stylesheet.',
        code: `const grid = css\`
  display: grid;
  gap: \${t.space.md};
  transition: transform 160ms ease;

  @media (width >= 760px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: \${t.space.xl};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
\`;`,
      },
      {
        title: 'Container queries and sibling block selectors',
        body: 'Use CSS container queries when a component should adapt to its allocated box rather than the full viewport, such as collapsing a toolbar button label when its host pane narrows. You can also interpolate another block declared in the same file as .${blockName} to coordinate parent and child states without inventing global class names.\n\nContainer queries are ideal for local layout adaptation while leaving broader window layout decisions to your app.',
        code: `const label = css\`
  font-size: \${t.fontSize.sm};
\`;

const toolbar = css\`
  container-type: inline-size;
  display: flex;
  align-items: center;
  gap: \${t.space.sm};
  padding: \${t.space.sm};
  background: \${t.color.raised};
  color: \${t.color.text};

  @container (width < 320px) {
    & .\${label} {
      display: none;
    }
  }
\`;`,
      },
      {
        title: 'Global rules, keyframes, and font faces',
        body: 'At-rules that cannot nest inside a style rule are disallowed inside css blocks (F004): @keyframes, @font-face, @property, and statement-form @layer declarations belong in css.global instead.\n\nReference the animation name or font family from any normal block. Rules that must lead a stylesheet, namely @import, @namespace, and @charset, are rejected in both css and css.global and belong at the top of your CSS entry file.',
        code: `import { css } from 'flair';
import { t } from './theme';

css.global\`
  @keyframes spin {
    to { rotate: 1turn; }
  }
\`;

const spinner = css\`
  width: 18px;
  height: 18px;
  border: 2px solid \${t.color.border};
  border-top-color: \${t.color.accent};
  border-radius: \${t.radius.full};
  animation: spin 700ms linear infinite;
\`;`,
      },
    ],
  },
  {
    id: 'ssr-and-bundling',
    title: 'SSR, bundling, and libraries',
    intro:
      'Compiled Flair produces one static CSS file and plain class strings. Server rendering needs no style collector, no stream flushing hook, and no client hydration mismatch handling.',
    sections: [
      {
        title: 'Vite, Next.js, and SvelteKit SSR',
        body: 'In Vite (React or SvelteKit) and Next.js (webpack or Turbopack), the build plugin rewrites every block to its class string and emits the stylesheet where @import "flair"; sits. Server components, SSR routes, and client bundles all receive the exact same class names because names are hashed from project-relative file path and block content.\n\nIn Vite SSR, flair/vite automatically configures ssr.noExternal for packages listed in libs so library source files are rewritten on the server as well as the client.',
        code: `// next.config.mjs (covers App Router, Pages Router, webpack, and Turbopack)
import { withFlair } from 'flair/next';

export default withFlair({});

// app/globals.css
@import "flair";`,
      },
      {
        title: 'Node and AWS Lambda SSR with esbuild',
        body: 'For server-rendered HTML in Node or AWS Lambda, bundle with flair/esbuild placed before any plugin that loads TypeScript or CSS, set platform to node, and configure loader for .css as text. Importing your CSS entry then returns the compiled stylesheet string to inline directly into your HTML response.\n\nAWS CDK NodejsFunction does not accept custom esbuild plugins. Bundle the handler with a Node script using esbuild directly and deploy the output directory with lambda.Function and lambda.Code.fromAsset.',
        code: `// build.mjs
import { build } from 'esbuild';
import flair from 'flair/esbuild';

await build({
  entryPoints: ['src/handler.ts'],
  bundle: true,
  platform: 'node',
  loader: { '.css': 'text' },
  outdir: 'dist',
  plugins: [flair()],
});

// src/handler.ts
import styles from './index.css';

export const renderPage = (body: string) =>
  \`<!doctype html><html><head><style>\${styles}</style></head><body>\${body}</body></html>\`;`,
      },
      {
        title: 'Saved user colors before first paint',
        body: 'When a visitor saves a preferred accent color and light or dark scheme, apply the layer class and runtime variable on the root html element before the first paint so the page never flashes the default theme.\n\nOn an SSR route, read the preference from a cookie or URL and emit className and inline --base directly on html. On a static site, run a tiny synchronous inline script in head that validates the stored value, adds the layer class, sets the custom property, and falls back cleanly if storage is empty or malformed.',
        code: `<!-- In index.html <head>, before the body renders -->
<script>
  try {
    const saved = JSON.parse(localStorage.getItem('theme') || '{}');
    const html = document.documentElement;
    if (/^#[0-9a-f]{6}$/i.test(saved.base)) {
      html.classList.add('picked');
      html.style.setProperty('--base', saved.base);
    }
    if (saved.scheme === 'light' || saved.scheme === 'dark') {
      html.classList.add(saved.scheme);
    }
  } catch {}
</script>`,
      },
      {
        title: 'Component libraries and cascadeLayer',
        body: 'A Flair component library ships its TypeScript source files, including its theme and css blocks, so the consuming application compiles them into one stylesheet. List the package name under "flair": { "libs": [...] } in the app package.json.\n\nLibrary styles are always emitted before app styles so classes passed by the app override library defaults. Because layer names are global CSS classes, libraries should prefix their layers (for example acme-dark instead of dark). If your app uses Tailwind v4, set cascadeLayer to components so utility classes can override Flair blocks.',
        code: `{
  "flair": {
    "libs": ["@acme/ui"],
    "cascadeLayer": "components",
    "contrast": 4.5
  }
}`,
      },
    ],
  },
  {
    id: 'checking-and-limits',
    title: 'Checking and limitations',
    intro:
      'Every build and every flair check run executes the same Rust static analyzer. Knowing both what Flair proves and what it intentionally leaves unverified keeps contrast checks honest.',
    sections: [
      {
        title: 'What the compiler enforces',
        body: 'Flair checks structural rules (F000 through F012), off-system color literals (F101), and text-on-background contrast (F201). Unknown tokens suggest the closest valid token paths. Off-system colors in color-bearing properties suggest the nearest theme token by OKLab distance and include an automatic fix when a theme token matches exactly in every scheme.\n\nEvery rule that pairs color with background or background-color is evaluated across the theme and every layer, in both light and dark schemes, using color2k getContrast (WCAG 2 luminance). The default threshold is 4.5:1.',
        code: `error[F201]: Contrast 1.99:1 is below 4.5:1: #7a5600 on #3a2f00 in theme (dark).
  --> check/notice.tsx:17:3
   |
17 |   color: \${t.color.noticeText};
   |   ^^^^^^^^^^^^^^^^^^^^^^^^^^^^
   |
   = help: Text colors that pass on this background: \`color.text\` (11.24:1). For large text, write /* contrast: 3 */ in the rule.`,
      },
      {
        title: 'Per-rule pragmas and project options',
        body: 'Adjust the global minimum contrast ratio between 1 and 21 with the contrast option in package.json under flair. For large display headings or icons where 3:1 is appropriate, place /* contrast: 3 */ inside that rule.\n\nUse /* contrast: off */ to opt out one rule from contrast checking or /* tokens: off */ to allow a deliberate raw color literal in one rule. Both comments apply only to the rule containing them and do not cascade into nested rules.',
        code: `const headline = css\`
  /* contrast: 3 */
  font-size: \${t.fontSize.xxl};
  background: \${t.color.surface};
  color: \${t.color.accentText};
\`;

const swatchFrame = css\`
  /* tokens: off */
  border: 1px solid #0000001a;
\`;`,
      },
      {
        title: 'Unverified is not passing',
        body: 'Flair checks color and background pairs declared in the same rule or inherited from enclosing rules within the same block. It does not infer the background painted by an ancestor DOM element in another component. Pseudo-elements such as ::before and ::after only form a pair when they declare both sides themselves.\n\nWhenever either side depends on a non-token CSS variable (such as a runtime user color), currentcolor, a gradient or image, or a translucent background, the compiler cannot prove the ratio for that context. It skips that context and counts the pair as unverified in the summary rather than falsely marking it passed. For runtime colors, validate chosen picks in the browser or with color2k getContrast.',
        code: `$ npx flair check
flair: no errors in 14 files and 38 blocks, 24 color pairs checked, 3 unverified`,
      },
      {
        title: 'Static rules, browser targets, and edge cases',
        body: 'Because the compiler never executes your JavaScript, theme() and t.layer() require static object literals, css and css.global must sit at module top level (F009), and blocks may interpolate only tokens, color function calls on tokens, or same-file block classes (F002). Dynamic imports of flair bypass rewriting and load the runtime.\n\nFlair emits light-dark() and CSS relative color syntax (hsl(from ...), rgb(from ...), color(from ...)), both Baseline 2024. Three narrow cases can differ slightly between build-time color2k math and browser CSS formulas: mix() on colors with different alpha channels, hue on near-black hsl() literals, and readableColor() within 0.00001 of the 0.179 luminance boundary. Finally, a layer pin pointing at a runtime variable requires that variable to be set rather than falling back to the theme default, and if an external CSS minifier lowers light-dark(), a pinned light-dark() value keeps the color scheme where it was pinned.',
      },
    ],
  },
  {
    id: 'agent-workflow',
    title: 'Working with coding agents',
    intro:
      'Flair was shaped by agent evals so humans and coding agents share one compact reference, one machine-readable token manifest, and one verifier that catches contrast regressions before review.',
    sections: [
      {
        title: 'Give the agent llms.txt and your manifest',
        body: 'The flair package ships packages/flair/llms.txt, a concise single-page reference covering every API and compiler rule. Pair it with the output of flair manifest --md so an agent sees your exact token paths, CSS variable names, values, and layers before writing a line of CSS.\n\nKeeping token paths and layer names grounded in the manifest prevents agents from guessing variable names or inventing ad-hoc hex colors.',
        code: `# Generate an up-to-date token and layer summary for your repo docs
npx flair manifest --md > docs/design-tokens.md`,
      },
      {
        title: 'Check and repair with JSON diagnostics',
        body: 'Have agents run npx flair check --json after editing styles. Every diagnostic carries a stable code, file path, line and column span, human-readable help text, and a replacement fix string whenever a safe mechanical fix exists (such as replacing an exact raw hex literal with its token).\n\nWhen F201 reports a contrast failure in one scheme or layer, fix only the failing case with light-dark() or a derived token instead of darkening or lightening the scheme that already passes.',
        code: `// Failing token (6.04:1 in light, 1.99:1 in dark)
noticeText: '#7a5600',

// Fix only the failing dark scheme and keep the working light value
noticeText: 'light-dark(#7a5600, #f2c86b)',`,
      },
      {
        title: 'Rules agents should always follow',
        body: 'Keep every css and css.global call at module top level, never inside a component body or function argument. Never interpolate props or state into a css template; pass runtime values through CSS custom properties or themeVars.\n\nNever write raw color literals inside blocks or hand-pick hex codes for hover, pressed, soft, or text-on-color states. Derive them from palette or semantic tokens using darken, lighten, mix, transparentize, or readableColor, and run flair check before presenting a diff for review.',
      },
    ],
  },
];
