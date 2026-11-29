// FEEDBACK.md: what the agent's own toolchain said about its first attempt,
// the typecheck and the build, and nothing the harness measured. For the flair
// arm the build output holds the `flair check` diagnostics.
import { clean } from './outcome.mjs';

// Lines with nothing to act on: Vite's progress and its list of assets.
const progress =
  /^(vite v\S+ building .*|transforming\.\.\.|rendering chunks\.\.\.|computing gzip size\.\.\.|✓ \d+ modules transformed\.|✓ built in .*|✗ Build failed in .*|dist\/.*)$/;

/**
 * A tool's output without Vite's progress lines, without stack frames into
 * the tools, and with paths relative to the app, which the harness builds in
 * a folder of its own.
 */
export const trim = (output, dir) => {
  const kept = [];
  // After its stack frames Node prints an error's properties, up to a `}`.
  let properties = false;
  for (const line of output.replaceAll(`${dir}/`, '').split('\n')) {
    if (properties) properties = line !== '}';
    else if (/^\s+at /.test(line)) properties = line.endsWith(' {');
    else if (!progress.test(line)) kept.push(line);
  }
  return kept
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

const section = (title, { pass, output }) =>
  `## ${title}\n\n${pass ? 'Passed.' : `\`\`\`text\n${output}\n\`\`\``}`;

export const feedbackMd = (result) =>
  clean(result)
    ? 'The typecheck and the build passed with no errors.\n'
    : `${section('Typecheck: `tsc --noEmit`', result.typecheck)}\n\n${section('Build: `vite build`', result.build)}\n`;
