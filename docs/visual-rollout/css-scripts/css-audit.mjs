// CSS consolidation (Nov 2026): dead-selector audit.
//   node css-audit.mjs [--remove] [--level=html|src] <htmlDir...>
// A selector is dead when it requires a class, id or attribute that no built page uses (class/id/attribute names
// in every *.html under the given build folders) and that the site scripts (src/assets/js) never mention.
// --level=src (default) is stricter: the token must also be absent from the templates (src/templates, src/lib,
// src/build.mjs), so markup a content edit could bring back keeps its styles.
// --remove rewrites src/assets/css/*.css: dead selectors leave their selector list; a rule with none left goes,
// and so does a comment whose whole group (the rules up to the next comment) went.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, walk, selectorTokens, splitTop } from './css-lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const args = process.argv.slice(2);
const REMOVE = args.includes('--remove');
const LEVEL = (args.find((a) => a.startsWith('--level=')) || '--level=src').split('=')[1];
const PRUNE_IS = args.includes('--prune-is');
let prunedAlts = 0;
const ONLY = (args.find((a) => a.startsWith('--files=')) || '').split('=')[1];
const dirs = args.filter((a) => !a.startsWith('--'));
const CSS_DIR = join(ROOT, 'src/assets/css');
const files = readFileSync(join(ROOT, 'src/build.mjs'), 'utf8').match(/const cssOrder = \[([^\]]*)\]/)[1].match(/'([^']+)'/g).map((s) => s.slice(1, -1));

const htmlClasses = new Set(), htmlIds = new Set(), htmlAttrs = new Set();
const walkDir = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walkDir(p); else if (f.endsWith('.html')) scanHtml(readFileSync(p, 'utf8')); } };
function scanHtml(h) {
  for (const m of h.matchAll(/<[a-zA-Z][^>]*>/g)) {
    const tag = m[0];
    for (const a of tag.matchAll(/\s([a-zA-Z_:][-\w:.]*)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g)) {
      htmlAttrs.add(a[1].toLowerCase());
      const v = (a[2] || '').replace(/^["']|["']$/g, '');
      if (a[1] === 'class') v.split(/\s+/).filter(Boolean).forEach((c) => htmlClasses.add(c));
      if (a[1] === 'id') htmlIds.add(v);
    }
  }
}
for (const d of dirs) walkDir(join(ROOT, d));
const words = (dir, re) => { const s = new Set(); for (const f of readdirSync(dir).filter((x) => re.test(x))) for (const w of readFileSync(join(dir, f), 'utf8').match(/[\w-]+/g) || []) s.add(w); return s; };
const jsWords = words(join(ROOT, 'src/assets/js'), /\.js$/);
const srcWords = new Set([...words(join(ROOT, 'src/templates'), /\.mjs$/), ...words(join(ROOT, 'src/lib'), /\.mjs$/), ...words(join(ROOT, 'src'), /^build\.mjs$/)]);
// Template class prefixes built with interpolation, e.g. `btn--${kind}` -> "btn--".
const dynPrefixes = new Set();
for (const dir of ['src/templates', 'src/lib']) for (const f of readdirSync(join(ROOT, dir)).filter((x) => x.endsWith('.mjs'))) for (const m of readFileSync(join(ROOT, dir, f), 'utf8').matchAll(/([a-zA-Z][\w-]*[-_])\$\{/g)) dynPrefixes.add(m[1]);

// --keep=a,b*,c : tokens kept although no build uses them today (markup that content can bring back: placeholders,
// verify flags, uploaded case images, empty states). A trailing * keeps every token with that prefix.
const KEEP = ((args.find((a) => a.startsWith('--keep=')) || '').split('=')[1] || '').split(',').filter(Boolean);
const live = (kind, t) => {
  if (KEEP.some((k) => (k.endsWith('*') ? t.startsWith(k.slice(0, -1)) : t === k))) return true;
  const inHtml = kind === 'class' ? htmlClasses.has(t) : kind === 'id' ? htmlIds.has(t) : htmlAttrs.has(t.toLowerCase());
  if (inHtml || jsWords.has(t)) return true;
  if (kind === 'class' || kind === 'id') { for (const p of [...dynPrefixes]) if (t.startsWith(p)) return LEVEL === 'src' || jsWords.has(p); }
  if (LEVEL === 'src' && srcWords.has(t)) return true;
  return false;
};
const deadTokens = (tok) => [...tok.classes.filter((c) => !live('class', c)).map((c) => '.' + c), ...tok.ids.filter((c) => !live('id', c)).map((c) => '#' + c), ...tok.attrs.filter((c) => !live('attr', c)).map((c) => '[' + c + ']')];
function selectorDead(sel) {
  const { req, opt } = selectorTokens(sel);
  const d = deadTokens(req);
  if (d.length) return d;
  for (const o of opt) {
    if (o.fn === 'nth-child' || o.fn === 'nth-of-type') continue;
    const alts = splitTop(o.inner, ',');
    const deadAlts = alts.map((a) => selectorDead(a.replace(/^[>+~]\s*/, '')));
    if (deadAlts.every((x) => x)) return [`:${o.fn}(${deadAlts.flat().join(' ')})`];
  }
  return null;
}

let total = { rules: 0, deadRules: 0, deadSels: 0, bytes: 0 };
const report = [];
for (const f of files) {
  if (ONLY && !ONLY.split(',').includes(f)) continue;
  const p = join(CSS_DIR, f); const text = readFileSync(p, 'utf8');
  const items = parse(text);
  const edits = []; // [start, end, replacement]
  const removedRules = new Set();
  let rules = 0, deadRules = 0, deadSels = 0, bytes = 0;
  walk(items, (it) => {
    if (it.type !== 'rule' || it.ctx.some((c) => c.startsWith('@keyframes'))) return;
    rules++;
    const dead = it.selectors.map((s) => [s, selectorDead(s)]);
    // Inside a live selector, dead alternatives of :is()/:where() go too, when that cannot lower the specificity
    // (:where() has none; :is() takes its most specific alternative, so only alternatives no more specific than a kept one go).
    const spec = (s) => { const t = s.replace(/::?[\w-]+\((?:[^()]|\([^()]*\))*\)/g, (m) => (/^:(is|not|has)\(/.test(m) ? ' ' + m.slice(m.indexOf('(') + 1, -1) : /^:where/.test(m) ? '' : ' .x')); return [(t.match(/#[\w-]+/g) || []).length, (t.match(/\.[\w-]+|\[[^\]]*\]|:(?!:)[\w-]+/g) || []).length, (t.match(/(^|[\s>+~(,])[a-z][\w-]*/gi) || []).length]; };
    const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
    const pruneIs = (s) => s.replace(/:(is|where)\(((?:[^()]|\([^()]*\))*)\)/g, (m, fn, inner) => {
      const alts = splitTop(inner, ','); const live = alts.filter((a) => !selectorDead(a)); const gone = alts.filter((a) => selectorDead(a));
      if (!gone.length || !live.length) return m;
      if (fn === 'is') { const top = live.map(spec).sort(cmp).pop(); if (gone.some((g) => cmp(spec(g), top) > 0)) return m; }
      for (const g of gone) report.push(`${f}: ${s}   :${fn}() alternative ${g}`);
      prunedAlts += gone.length;
      return `:${fn}(${live.join(',')})`;
    });
    const final = it.selectors.map((sel, i) => (dead[i][1] ? null : PRUNE_IS ? pruneIs(sel) : sel));
    const keep = final.filter((x) => x !== null);
    const gone = dead.filter(([, d]) => d);
    const changed = final.some((x, i) => x !== null && x !== it.selectors[i]);
    if (!gone.length && !changed) return;
    deadSels += gone.length;
    for (const [s, d] of gone) report.push(`${f}: ${s}   <- ${d.join(' ')}`);
    if (!keep.length) { deadRules++; bytes += it.end - it.start; removedRules.add(it); edits.push([it.start, it.end, '']); }
    else edits.push([it.preludeStart, it.preludeEnd, keep.join(', ') + ' ']);
  });
  // @media / @supports left empty, and comment groups whose rules all went.
  const sweep = (list) => {
    let lastComment = null, groupRules = [];
    const flush = () => { if (lastComment && groupRules.length && groupRules.every((r) => removedRules.has(r))) edits.push([lastComment.start, lastComment.end, '']); };
    for (const it of list) {
      if (it.type === 'comment') { flush(); lastComment = it; groupRules = []; continue; }
      if (it.children) { sweep(it.children); const kids = it.children.filter((c) => c.type !== 'comment'); if (kids.length && kids.every((c) => removedRules.has(c))) { removedRules.add(it); edits.push([it.start, it.end, '']); } }
      groupRules.push(it);
    }
    flush();
  };
  sweep(items);
  total.rules += rules; total.deadRules += deadRules; total.deadSels += deadSels; total.bytes += bytes;
  console.log(`${f.padEnd(20)} rules ${String(rules).padStart(4)}  dead rules ${String(deadRules).padStart(4)}  dead selectors ${String(deadSels).padStart(4)}  ~${bytes} B`);
  if (REMOVE && edits.length) {
    // apply outermost edits only (an @media removal swallows the rule edits inside it), right to left
    edits.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    const outer = []; for (const e of edits) { if (outer.length && e[0] < outer[outer.length - 1][1]) continue; outer.push(e); }
    let out = text; for (const [s, e, r] of outer.reverse()) out = out.slice(0, s) + r + out.slice(e);
    out = out.replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, '\n\n');
    writeFileSync(p, out);
  }
}
if (PRUNE_IS) console.log(`pruned :is()/:where() alternatives: ${prunedAlts}`);
console.log(`TOTAL rules ${total.rules}, dead rules ${total.deadRules}, dead selectors ${total.deadSels}, ~${total.bytes} B`);
if (args.includes('--list')) console.log(report.join('\n'));
