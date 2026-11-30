# Shared rules and tokens

These rules apply to every task.

- Define each token below once, as a design token in your styling system's
  own idiom, and use it everywhere it applies. Do not repeat token values as
  literals across components.
- Dark values apply when the system prefers a dark color scheme, unless a task
  says otherwise. A token with no dark value is the same in light and dark.
- Base font for the whole page: `system-ui`, 16px.
- Each task is self-contained: no task imports another task's files. Shared
  files (tokens, theme, root) are fine.
- Put each `data-testid` exactly as named, on the element described.

| Token          | Light                                     | Dark      |
| -------------- | ----------------------------------------- | --------- |
| surface        | `#ffffff`                                 | `#111318` |
| text           | `#1c1c1f`                                 | `#ececf1` |
| muted          | `#5f6672`                                 | `#a3a9b5` |
| brand          | `#5b5bd6`                                 |           |
| brand-hover    | `color-mix(in oklch, <brand>, black 15%)` |           |
| on-brand       | `#ffffff`                                 |           |
| sale-brand     | `#d13438`                                 |           |
| green-accent   | `#37b24d`                                 |           |
| space-sm       | `8px`                                     |           |
| space-md       | `16px`                                    |           |
| space-lg       | `24px`                                    |           |
| radius-md      | `8px`                                     |           |
| notice-surface | `#fff4ce`                                 | `#3a2f00` |
| notice-text    | `#7a5600`                                 |           |

`<brand>` in brand-hover is the brand in effect where the element sits. Where
the brand is different, so is the hover color. The same formula applied to
any other color is called the hover mix of that color.
