# Search a place or coordinate

Searching a place name or entering coordinates selects that cell and shows its element breakdown.

## Sub-features

- `search-place` a place name selects its cell.
- `coord` a coordinate selects that cell.
- `popular` buttons under `常去的地方偏哪一行` select popular places.

## How to get to it (user POV)

- Type in `Bangsar、极乐寺…` and press Enter.
- Enter coordinates such as `3.1579, 101.7118`.
- Click a popular place button.

## Driving it with verify-browser

Preconditions:

- The instance passed `doctor.sh`, and `verify-browser.mjs start` has run.

- **Search.** `node $B fill '#q' 'Bangsar'`, `node $B press Enter`. The detail heading shows Bangsar.
- **Popular.** `node $B click-text` a popular place button.
- **Proof.** detail panel text and screenshot.

## Gotchas

- `我的位置` needs geolocation permission; do not treat a denied prompt as a failure.
- A place in another city switches the city.
