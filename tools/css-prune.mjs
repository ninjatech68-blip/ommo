// Remove CSS rules that match nothing. Conservative: a rule goes only when every selector in it
// is dead against the built HTML (OMMO_DIR, default dist) and the site/vendor scripts, AND none of
// its missing class/id names appear anywhere in templates, content or build code.
//   node tools/css-prune.mjs [--dry]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.env.OMMO_DIR = process.env.OMMO_DIR || 'dist';
const { parse, check, split, tpl } = await import('./css-usage.mjs');
const P = fileURLToPath(new URL('../', import.meta.url)).split('\\').join('/');
const vendor = readdirSync(P + 'src/assets/vendor').map((f) => readFileSync(P + 'src/assets/vendor/' + f, 'utf8')).join('\n');
const dry = process.argv.includes('--dry');
const files = readdirSync(P + 'src/assets/css').filter((f) => f.endsWith('.css'));
let removed = 0, bytes = 0;
for (const f of files) {
  const path = P + 'src/assets/css/' + f;
  let css = readFileSync(path, 'utf8');
  const cut = [];
  for (const r of parse(css)) {
    if (r.skip || !r.sel) continue;
    const res = split(r.sel).map((s) => check(s));
    if (res.some((x) => x.ok)) continue;
    const missing = [...new Set(res.flatMap((x) => x.missing))];
    if (!missing.length) continue;
    if (missing.some((m) => tpl.has(m.replace(/^[.#]/, '')) || vendor.includes(m.replace(/^[.#]/, '')))) continue;
    cut.push([r.selStart, r.end]);
  }
  if (!cut.length) continue;
  cut.sort((a, b) => b[0] - a[0]);
  for (const [a, b] of cut) { bytes += b - a; css = css.slice(0, a) + css.slice(b); }
  // Drop @media/@supports blocks left empty.
  for (let i = 0; i < 4; i++) css = css.replace(/@(media|supports)[^{]*\{\s*\}/g, '');
  removed += cut.length;
  console.log(`${f}: ${cut.length} rules`);
  if (!dry) writeFileSync(path, css.replace(/\n{3,}/g, '\n\n'));
}
console.log(`${dry ? 'would remove' : 'removed'} ${removed} rules, ~${(bytes / 1024).toFixed(1)} KB of source`);
