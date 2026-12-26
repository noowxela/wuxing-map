# City switching and side-by-side comparison

The top controls switch the map between Kuala Lumpur, Penang and Johor Bahru, and can show two cities side by side.

## Sub-features

- `city-switch` each city button loads that city's grid and summary.
- `compare` `跟槟城比` / `跟新山比` show two cities.
- `compare-off` `不并排` returns to one city.

## How to get to it (user POV)

- Choose `吉隆坡`, `槟城` or `新山 JB`.
- Choose `不并排`, `跟槟城比` or `跟新山比`.

## Driving it with verify-browser

Preconditions:

- The instance passed `doctor.sh`, and `verify-browser.mjs start` has run.

- **Switch.** `node $B goto "$URL/"`, wait about 3 s, `node $B click-text 槟城`. `button[data-c=pg]` has `aria-pressed=true` and the summary mentions Penang.
- **Compare.** `node $B click-text 跟新山比`. Two maps are shown.
- **Proof.** screenshots and `node $B aria`.

## Gotchas

- City data loads asynchronously; wait for the summary text to change.
