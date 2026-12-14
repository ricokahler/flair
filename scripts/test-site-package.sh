#!/bin/sh
# Exercise the exact tarball visitors install, outside the workspace.
set -eu
archive="$(pwd)/site/dist/flair.tgz"
app=$(mktemp -d)
trap 'rm -rf "$app"' EXIT
cd "$app"
echo '{"private":true,"type":"module"}' > package.json
npm install --ignore-scripts --no-audit --no-fund "$archive"
cat > app.mjs <<'JS'
import { theme, css, recipe, readableColor, themeVars } from 'flair';

const t = theme({
  input: { brand: '#2266ff' },
  color: { accent: '#2266ff', ink: readableColor('{color.accent}') },
});
const personal = t.layer('personal', { color: { accent: t.input.brand } });
const action = css`background: ${t.color.accent}; color: ${t.color.ink};`;
const button = recipe({ base: action, variants: { custom: { true: personal } } });
export const className = button({ custom: true });
export const style = themeVars(t, { input: { brand: '#ffc800' } });
JS
node_modules/.bin/flair check
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyze, link, load } from 'flair/compiler';
load(readFileSync(new URL(import.meta.resolve('flair/compiler.wasm'))));
const file = analyze('app.mjs', readFileSync('app.mjs', 'utf8'));
const output = link([file]);
assert.equal(output.manifest.blocks, 1);
assert.match(output.css, /--input-brand/);
const { className, style } = await import('./app.mjs');
assert.match(className, /^f\w+ personal$/);
assert.equal(style['--input-brand'], '#ffc800');
JS
