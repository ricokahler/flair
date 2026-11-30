Files written:
- src/theme.ts
- src/root.tsx
- src/tasks/t1/index.tsx
- src/tasks/t2/index.tsx
- src/tasks/t3/Tag.tsx
- src/tasks/t3/index.tsx
- src/tasks/t4/index.tsx
- src/tasks/t5/index.tsx
- src/tasks/t6/index.tsx
- src/tasks/t7/index.tsx

Feedback
- TASKS.md makes notice-text #7a5600 in both schemes, but that's 1.99:1 on the dark notice surface, and the docs say the build fails on F201. I followed the docs' fix (noticeText: light-dark(#7a5600, #f2c86b)), so t6 in dark doesn't match the spec as written. Either the task or the docs should say which one wins.
- brand-hover is color-mix(in oklch, …, black 15%), and none of the color2k functions does that. I wrote it as a plain CSS string with {color.brand} in it. The docs never say whether a token that only references another one this way is re-derived under a layer, the way darken/mix/readableColor tokens are. t2 and t4 depend on that.
- In a block, a hover mix of a run-time color can't be written: `black` is a raw color and var() isn't a token. The only route is to point a layer at a CSS variable (t.layer('swatch', { color: { brand: 'var(--swatch-color)' } })), and I had to work that out from §6. One line saying "for any run-time color, use a layer" would settle it.
- The rule "css.global … in a const" conflicts with the docs' own examples, which use a bare css.global`…`; statement. I followed the examples.
- One change that would help most: an "Inheritance and derivation" section that says exactly which tokens are re-derived under a layer (every {ref}, or only color2k calls) and how a plain-CSS formula like color-mix behaves there.
