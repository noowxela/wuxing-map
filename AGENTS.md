# For coding agents

Static site, no build. Deploy only `public/`, following [DEPLOY.md](DEPLOY.md), and run its checklist afterwards.

- Deploying makes the site public. Do it only when the repository owner asks for it. Keep the repository private.
- Do not minify, reformat, rename or regenerate files under `public/`; the page reads them by exact name and line number.
- Keep the data-source text in the page and `DATA-LICENSES.md`; the licences require it.
- Do not delete `public/404.html`.
- Preview locally with `npx wrangler pages dev`.
- The page and docs are in Simplified Chinese; keep new text in it.
