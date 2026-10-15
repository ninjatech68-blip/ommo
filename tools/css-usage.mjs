// Selector usage check: build first (OMMO_OUT=css node src/build.mjs), then: node tools/css-usage.mjs [--json]
// Used set = classes/ids in .out-css/**/*.html + every identifier-like token in string literals of src/assets/js/*.js.
// "tpl" set = tokens found anywhere in live templates/content (soft evidence).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const P = fileURLToPath(new URL('../', import.meta.url)).split('\\').join('/');
const walk = (d, ext, acc = []) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p, ext, acc); else if (p.endsWith(ext)) acc.push(p); } return acc; };
const cls = new Set(), ids = new Set(), tags = new Set();
for (const f of walk(P + (process.env.OMMO_DIR || '.out-css'), '.html')) {
  const h = readFileSync(f, 'utf8');
  for (const m of h.matchAll(/\sclass="([^"]*)"/g)) m[1].split(/\s+/).forEach((c) => c && cls.add(c));
  for (const m of h.matchAll(/\sid="([^"]*)"/g)) ids.add(m[1]);
  for (const m of h.matchAll(/<([a-z][a-z0-9-]*)/g)) tags.add(m[1]);
}
const js = new Set();
for (const f of [...walk(P + 'src/assets/js', '.js')].filter((f) => !/hero-lens/.test(f))) {
  const s = readFileSync(f, 'utf8');
  for (const m of s.matchAll(/(['"`])((?:\.|(?!\1).)*)\1/g)) for (const t of m[2].matchAll(/[A-Za-z_][\w-]*/g)) js.add(t[0]);
}
const tpl = new Set();
for (const f of [...walk(P + 'src/templates', '.mjs'), ...walk(P + 'content', '.json'), P + 'src/build.mjs'].filter((f) => !/hero-(lens|mark)/.test(f))) {
  const s = readFileSync(f, 'utf8');
  for (const t of s.matchAll(/[A-Za-z_][\w-]*/g)) tpl.add(t[0]);
}
const usedC = (c) => cls.has(c) || js.has(c);
const usedI = (i) => ids.has(i) || js.has(i);
// split by top-level commas
const split = (s) => { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map((x) => x.trim()).filter(Boolean); };
// returns {ok, missing[], tplOnly}
function check(sel) {
  const missing = [];
  // handle functional pseudos
  let s = sel;
  const fn = /:(not|is|where|has)\(/;
  let m;
  let ok = true;
  while ((m = fn.exec(s))) {
    const start = m.index, open = start + m[0].length - 1; let d = 0, i = open;
    for (; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')') { d--; if (!d) break; } }
    const inner = s.slice(open + 1, i);
    if (m[1] === 'is' || m[1] === 'where') { const alts = split(inner).map(check); if (!alts.some((a) => a.ok)) { ok = false; missing.push(...alts.flatMap((a) => a.missing)); } }
    else if (m[1] === 'has') { const alts = split(inner).map(check); if (!alts.some((a) => a.ok)) { ok = false; missing.push(...alts.flatMap((a) => a.missing)); } }
    s = s.slice(0, start) + ' ' + s.slice(i + 1);
  }
  s = s.replace(/\[[^\]]*\]/g, ' ').replace(/::?[\w-]+(\([^)]*\))?/g, ' ');
  for (const t of s.matchAll(/([.#]?)(-?[A-Za-z_][\w-]*|\*)/g)) {
    const [, p, n] = t;
    if (p === '.') { if (!usedC(n)) { ok = false; missing.push('.' + n); } }
    else if (p === '#') { if (!usedI(n)) { ok = false; missing.push('#' + n); } }
    else if (n !== '*' && !/^(html|body|svg|path|line|rect|circle|text|g|use|polyline|polygon|ellipse|tspan|from|to)$/.test(n) && !/^\d/.test(n)) { if (!tags.has(n)) { ok = false; missing.push(n); } }
  }
  return { ok, missing };
}
// minimal CSS parser producing rule list with file offsets
function parse(css) {
  const rules = []; let i = 0; const stack = [];
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, (c) => ' '.repeat(c.length));
  let start = 0;
  while (i < clean.length) {
    const ch = clean[i];
    if (ch === '{') {
      const pre = clean.slice(start, i).trim();
      if (pre.startsWith('@')) {
        if (/^@(media|supports|layer|container)/.test(pre)) { stack.push({ at: pre }); start = i + 1; i++; continue; }
        // keyframes / font-face: skip block
        let d = 1, j = i + 1; for (; j < clean.length && d; j++) { if (clean[j] === '{') d++; else if (clean[j] === '}') d--; }
        rules.push({ at: pre, selStart: start, end: j, skip: true }); i = j; start = j; continue;
      }
      let j = clean.indexOf('}', i);
      rules.push({ sel: pre, selStart: start + (clean.slice(start, i).length - clean.slice(start, i).trimStart().length), braceAt: i, end: j + 1, media: stack.map((x) => x.at).join(' / ') });
      i = j + 1; start = i; continue;
    }
    if (ch === '}') { stack.pop(); i++; start = i; continue; }
    i++;
  }
  return rules;
}
export { parse, check, split, tpl, cls, js };
if (process.argv[1].endsWith('css-usage.mjs')) {
  const files = ['tokens.css', 'base.css', 'layout.css', 'components.css', 'pages.css', 'pages-services.css', 'pages-org.css', 'v3.css', 'blueprint.css'];
  let dead = 0, total = 0, deadBytes = 0;
  const rows = [];
  for (const f of files) {
    const css = readFileSync(P + 'src/assets/css/' + f, 'utf8');
    for (const r of parse(css)) {
      if (r.skip) continue;
      total++;
      const sels = split(r.sel);
      const res = sels.map((s) => ({ s, ...check(s) }));
      const bad = res.filter((x) => !x.ok);
      if (bad.length) {
        const missingAll = [...new Set(bad.flatMap((b) => b.missing))];
        const inTpl = missingAll.filter((x) => tpl.has(x.replace(/^[.#]/, '')));
        rows.push({ f, sel: r.sel.replace(/\s+/g, ' ').slice(0, 140), all: bad.length === sels.length, missing: missingAll.join(' '), inTpl: inTpl.join(' ') });
        if (bad.length === sels.length) { dead++; deadBytes += r.end - r.selStart; }
      }
    }
  }
  if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 1));
  else for (const r of rows) console.log(`${r.all ? 'DEAD' : 'part'} ${r.f} | ${r.sel} | miss: ${r.missing}${r.inTpl ? ' | TPL: ' + r.inTpl : ''}`);
  console.error(`rules ${total}, fully dead ${dead} (~${(deadBytes / 1024).toFixed(1)} KB), partial ${rows.filter((r) => !r.all).length}`);
}
