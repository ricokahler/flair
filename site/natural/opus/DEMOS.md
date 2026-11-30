# Demos for the Flair website

Each demo is a small, good-looking piece of UI that shows one idea. Write it
the way you would naturally write it with Flair: the code is shown on the
website next to the result, so it should read well.

1. `card`: a product card (image area, title, price, a short muted line, a
   button) using the theme's spacing, radius, surface, text and accent tokens.
   The card's border turns accent-colored on hover.
2. `palette`: a color system for the theme: a small palette (a neutral and
   four hues) and the semantic tokens components use (surface, raised, text,
   muted, border, accent, a hover and a soft version of the accent, text that
   reads on the accent, danger, success), in light and dark. Derive what can
   be derived instead of picking every value. Render a grid of labeled
   swatches of the semantic tokens.
3. `accent-picker`: five accent colors to choose from. Picking one re-themes
   a preview panel (a filled button, a soft badge, a link) right away, and
   every color derived from the accent follows the pick. The colors can be
   any CSS colors and are only known at run time.
4. `dark-panel`: a light section that contains a panel which is always dark,
   whatever the system setting.
5. `sale`: a "sale" area where the accent is red. Inside it, a dark panel.
   Both must apply: the dark panel inside the sale area is dark and red.
6. `progress`: a progress bar whose width follows a range slider.
7. `override`: a `Button` component with its own padding, and a parent that
   makes one button roomier by passing it a class. The parent's style must
   win, without `!important`.
8. `variants`: a `Button` with variants (solid, outline, ghost) and sizes
   (sm, md, lg), shown as a grid.
9. `spinner`: a loading spinner that rotates with a CSS animation.
10. `theme-toggle`: three buttons (light, dark, system) that set the color
    scheme of a demo frame, and the frame showing a card in that scheme.
11. `site-theme`: a whole small page (a header, a paragraph, a code block,
    a card, a button, a text input with a focus ring) themed from one base
    color and a light or dark choice, both picked by the visitor at run time.
    Surfaces, text, muted text, borders, the accent and its hover and soft
    shades, text on the accent, the focus ring and the code block's colors
    all follow the pick. Pink is the default base color.
