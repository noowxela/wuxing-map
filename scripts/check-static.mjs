#!/usr/bin/env node
// Static-site guard for public/: catches broken references before they are deployed.
//   node scripts/check-static.mjs
// Fails (exit 1) when:
//   - a local src/href in public/*.html, or a url() in public/**/*.css, points at a missing file
//   - a './x.js' module the page code imports or fetches by literal name is missing
//   - a .js file under public/ does not parse (checked as a classic script and as a module)
//   - a .json file under public/ is not valid JSON
//   - public/index.html or public/404.html is missing (404.html stops the host serving index.html for missing files)
// Warns (exit 0) about data folders listed in WARN_MISSING_DATA that are not committed yet.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import os from 'node:os';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PUB = path.join(ROOT, 'public');
const errors = [];
const warnings = [];

// Regions/places whose data folder is referenced by the page. Missing ones are reported as warnings
// until the data is committed; present ones must contain the files the code loads.
const DATA_DIRS = [];
const DATA_REQUIRED = [];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const rel = (p) => path.relative(ROOT, p);
const isLocal = (u) => u && !/^(https?:|data:|blob:|mailto:|tel:|#|\/\/)/i.test(u);
function resolveRef(fromFile, u) {
  u = u.split('#')[0].split('?')[0];
  if (!u) return null;
  if (u.startsWith('/')) return path.join(PUB, u);
  return path.resolve(path.dirname(fromFile), u);
}

if (!fs.existsSync(PUB)) { console.error('check-static: public/ is missing'); process.exit(1); }
for (const f of ['index.html', '404.html']) if (!fs.existsSync(path.join(PUB, f))) errors.push('public/' + f + ' is missing');

const files = walk(PUB);

for (const f of files.filter((f) => f.endsWith('.html'))) {
  const html = fs.readFileSync(f, 'utf8');
  for (const m of html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/g)) {
    const u = m[1];
    if (!isLocal(u) || u.includes('${')) continue;
    const target = resolveRef(f, u);
    if (target && !fs.existsSync(target)) errors.push(rel(f) + ': ' + u + ' does not exist');
  }
}

for (const f of files.filter((f) => f.endsWith('.css'))) {
  const css = fs.readFileSync(f, 'utf8');
  for (const m of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
    const u = m[1].trim();
    if (!isLocal(u)) continue;
    const target = resolveRef(f, u);
    if (target && !fs.existsSync(target)) errors.push(rel(f) + ': url(' + u + ') does not exist');
  }
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'check-static-'));
for (const f of files.filter((f) => f.endsWith('.js'))) {
  const src = fs.readFileSync(f, 'utf8');
  let ok = false, msg = '';
  for (const ext of ['js', 'mjs']) {
    const t = path.join(tmp, 'probe.' + ext);
    fs.writeFileSync(t, src);
    try { execFileSync(process.execPath, ['--check', t], { stdio: ['ignore', 'pipe', 'pipe'] }); ok = true; break; }
    catch (e) { msg = String(e.stderr || e.message).split('\n').filter(Boolean).slice(0, 3).join(' | '); }
  }
  if (!ok) errors.push(rel(f) + ': does not parse: ' + msg.replaceAll(tmp + '/', ''));

  // literal './name.js' references (dynamic import, worker, script src)
  for (const m of src.matchAll(/["'`](\.\/[A-Za-z0-9_-]+\.js)["'`]/g)) {
    const target = path.resolve(path.dirname(f), m[1]);
    if (!fs.existsSync(target)) errors.push(rel(f) + ': references ' + m[1] + ', which does not exist');
  }
}
fs.rmSync(tmp, { recursive: true, force: true });

for (const f of files.filter((f) => f.endsWith('.json'))) {
  try { JSON.parse(fs.readFileSync(f, 'utf8')); }
  catch (e) { errors.push(rel(f) + ': invalid JSON: ' + e.message); }
}

for (const d of DATA_DIRS) {
  const dir = path.join(PUB, d);
  if (!fs.existsSync(dir)) { warnings.push('public/' + d + '/ is not committed yet; the page shows its "not loaded" message for it'); continue; }
  for (const need of DATA_REQUIRED) if (!fs.existsSync(path.join(dir, need))) errors.push('public/' + d + '/' + need + ' is missing');
}

for (const w of warnings) console.log('warning: ' + w);
for (const e of errors) console.log('error: ' + e);
console.log('check-static: ' + files.length + ' files, ' + errors.length + ' error(s), ' + warnings.length + ' warning(s)');
process.exit(errors.length ? 1 : 0);
