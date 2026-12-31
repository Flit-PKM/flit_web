# CSS (`src/css`)

## Role

Vanilla CSS design system. Entry: `style.css`. Layers: reset, base, colors, layout, components, primitives.

## Invariants

- No `<style>` in Svelte files
- No Svelte-only selectors (`:global(...)`) in these files
- Add classes to shared CSS before using them in markup
- Runtime values only as CSS custom properties (`style:--note-accent`, `style:--swatch`); no inline visual styles
- SVG presentation (`fill`, `stroke`, `stroke-width`) lives in `base.css`; markup keeps geometry only
- Textarea autosize uses `field-sizing: content`

## Primitives (layout + surfaces)

- **`stack`** / **`cluster`** — column and row layout
- **`surface`** / **`card`** — bordered panels
- **`btn`**, **`input`**, **`badge`**, **`alert`**, **`dialog`**

Domain CSS in `components.css` is visual behavior only (prose, notes, editor, plans).

## See also

- [AGENTS.md](../../AGENTS.md)
