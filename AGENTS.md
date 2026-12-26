# For coding agents

Static site, no build. Deploy only `public/`, following [DEPLOY.md](DEPLOY.md), and run its checklist afterwards.

- Deploying makes the site public. Do it only when the repository owner asks for it. Keep the repository private.
- Do not minify, reformat, rename or regenerate files under `public/`; the page reads them by exact name and line number.
- Keep the data-source text in the page and `DATA-LICENSES.md`; the licences require it.
- Do not delete `public/404.html`.
- Preview locally with `npx wrangler pages dev`.
- The page and docs are in Simplified Chinese; keep new text in it.

## Verification and rules

After changing `public/`, prove the page still works with [`.cursor/skills/verify-wuxing-map/SKILL.md`](.cursor/skills/verify-wuxing-map/SKILL.md). Before pushing, run `node scripts/check-static.mjs`; CI runs the same command.

| Rule | Enforced by |
| --- | --- |
| Local `src`/`href` in `public/*.html` and `url()` in CSS point at files that exist | `scripts/check-static.mjs` (CI `ci.yml`) |
| Every `.js` under `public/` parses, and every literal `./x.js` it loads exists | `scripts/check-static.mjs` (CI `ci.yml`) |
| Every `.json` under `public/` is valid JSON | `scripts/check-static.mjs` (CI `ci.yml`) |
| `public/index.html` and `public/404.html` exist | `scripts/check-static.mjs` (CI `ci.yml`) |
| Do not minify, reformat, rename or regenerate files under `public/` | review only (needs judgment about generated data) |
| Keep the data-source text in the page and `DATA-LICENSES.md` | review only |
