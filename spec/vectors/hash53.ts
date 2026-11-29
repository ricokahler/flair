// Writes hash53.json from the reference runtime, so the compiler's class names
// are tested against packages/flair/src/core.ts (SPEC 6.3).
// Run: node spec/vectors/hash53.ts > spec/vectors/hash53.json
import { className, hash53 } from '../../packages/flair/src/core.ts';

const key = (path: string, k: number, text: string) => `${path}\0${k}\0${text}`;

const inputs = [
  '',
  'a',
  'abc',
  'padding: 8px;',
  key('src/Card.tsx', 0, '\n  padding: var(--space-lg);\n'),
  key('src/Card.tsx', 1, '\n  padding: var(--space-lg);\n'),
  key('@acme/ui/src/Button.tsx', 0, 'font-weight: 600;'),
  key('src/Quote.tsx', 0, 'quotes: "\\201C" "\\201D";'),
  'café crème',
  'Größe: 12px; 中文 日本語',
  '😀',
  '𝒜𝒷𝒸 and 🎨 colors',
  key('src/émoji.tsx', 2, 'content: "🚀";'),
  '\u0000\u0001\u007f\u0080߿ࠀ￿',
  'x'.repeat(1000),
  'The quick brown fox jumps over the lazy dog',
];

const vectors = inputs.map((input) => ({
  input,
  hash: hash53(input),
  class: className(input),
}));
console.log(JSON.stringify(vectors, null, 2));
