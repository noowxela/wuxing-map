# Grid size, view modes and layers

Grid size, view mode, element filters, zoom and layer layout change how the grid is drawn.

## Sub-features

- `grid-size` switches between 500 m, 100 m and 10 m cells.
- `mode` switches `跟全城比`, `哪行最强`, `只看地表`.
- `chip` `只看木` … `只看水` isolates one element.
- `layout` `叠合`, `错开`, `平铺`.
- `zoom` zoom buttons.

## How to get to it (user POV)

- Use `格子大小`, `看法`, `只看一行`, `拆开看` and the zoom buttons.

## Driving it with verify-browser

Preconditions:

- The instance passed `doctor.sh`, and `verify-browser.mjs start` has run.

- **Grid.** `node $B click-text '500 米'`. `button[data-s="500"]` has `aria-pressed=true` and the caption changes.
- **Mode.** `node $B click-text 只看地表`.
- **Chip.** `node $B click-text 只看木`.
- **Proof.** screenshots and `node $B aria`.

## Gotchas

- At 10 m the first two modes look almost the same; the page says so.
