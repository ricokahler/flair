# Friction the agents reported

Opus:
- Accent text on the soft accent fails contrast in dark (about 3.0:1 with the
  docs' own color system), so it added `accentText`.
- No way to put a color function inside `light-dark()`; it added helper tokens
  `paper` and `ink`. Wanted: a `lightDark(light, dark)` color function.
- Wanted `style={{ background: t.color[token] }}` for swatches and
  `style={{ background: color }}` for picker buttons; unsure if allowed.
- `t.palette.pink` is `var(--palette-pink)`, so a color input's default hex is
  written twice.
- Unsure whether the contrast check fails or skips layers pointing at `var()`,
  and whether a layer may override a palette token and have the chain follow.
- Unsure whether two layers may sit on one element.

Luna:
- Wanted `width: ${percent}%`; used a CSS variable.
- Wanted the layer to derive every token at run time; derived colors in
  JavaScript and passed CSS variables instead (the theme's derived tokens
  already follow a layer that points the base at a variable).
