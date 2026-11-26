// CSS consolidation (Nov 2026): override audit over the files in src/build.mjs cssOrder.
//   node css-overrides.mjs [--stats] [--list] [--remove-shadowed] [--fold]
// A declaration is SHADOWED when a later declaration of the same property, for the same selector (selector lists
// are compared selector by selector), applies whenever it does (the later one's @media/@supports conditions are a
// subset of its own) and the !important flags do not reverse the order. A shadowed declaration never wins, so
// --remove-shadowed deletes it (only when every selector of its rule is shadowed; never a fallback pair inside one rule).
// --fold moves an overriding declaration up into the rule it overrides (same selector list, same conditions,
// in an EARLIER file) and deletes it at the later position, when no declaration in between could compete:
// none of the same property whose rightmost compound shares a class, id or element with the folded selector.
// --stats prints rule/declaration counts and the share of declarations that override an earlier file.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, walk, splitTop } from './css-lib.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const args = new Set(process.argv.slice(2));
const CSS_DIR = join(ROOT, 'src/assets/css');
const files = readFileSync(join(ROOT, 'src/build.mjs'), 'utf8').match(/const cssOrder = \[([^\]]*)\]/)[1].match(/'([^']+)'/g).map((s) => s.slice(1, -1));
const norm = (s) => s.replace(/\s+/g, ' ').replace(/\s*([>+~,])\s*/g, '$1').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim();
const texts = {}; const decls = []; let order = 0; const rules = [];
for (const f of files) {
  texts[f] = readFileSync(join(CSS_DIR, f), 'utf8');
  walk(parse(texts[f]), (it) => {
    if (it.type !== 'rule' || it.ctx.some((c) => c.startsWith('@keyframes'))) return;
    const r = { file: f, it, sels: it.selectors.map(norm), ctx: it.ctx.map(norm), idx: rules.length };
    rules.push(r);
    // locate each declaration's text span inside the body (for removal)
    const bodyStart = it.preludeEnd + 1; const body = texts[f].slice(bodyStart, it.end - 1);
    let cursor = 0;
    r.decls = it.decls.map((d) => {
      const re = new RegExp(`(^|[;{\\s])(${d.prop.replace(/[-]/g, '\\-')}\\s*:[^;]*?)(;|$)`, 'i');
      const sub = body.slice(cursor); const m = sub.match(re);
      let span = null;
      if (m) { const s = cursor + m.index + m[1].length; const e = s + m[2].length + (m[3] === ';' ? 1 : 0); span = [bodyStart + s, bodyStart + e]; cursor = e; }
      const o = { ...d, rule: r, order: order++, span };
      decls.push(o); return o;
    });
  });
}
const covers = (later, earlier) => later.ctx.every((c) => earlier.ctx.includes(c));
// index by selector+prop
const bySelProp = new Map();
for (const d of decls) for (const s of d.rule.sels) { const k = s + '|' + d.prop; if (!bySelProp.has(k)) bySelProp.set(k, []); bySelProp.get(k).push(d); }
const shadowedBy = (d, s) => (bySelProp.get(s + '|' + d.prop) || []).find((l) => l.order > d.order && l.rule !== d.rule && covers(l.rule, d.rule) && !(d.important && !l.important));
const shadowed = decls.filter((d) => d.rule.sels.every((s) => shadowedBy(d, s)));
const fileIdx = (f) => files.indexOf(f);
// a declaration "overrides an earlier file" when it shadows (or partly shadows) one from an earlier file
const overriding = new Set();
for (const d of decls) for (const s of d.rule.sels) { const l = shadowedBy(d, s); if (l && fileIdx(l.rule.file) > fileIdx(d.rule.file)) overriding.add(l); }

if (args.has('--stats') || args.size === 0) {
  console.log('file                 rules  decls  overriding-earlier-file  shadowed(dead)');
  let T = [0, 0, 0, 0];
  for (const f of files) {
    const rs = rules.filter((r) => r.file === f); const ds = decls.filter((d) => d.rule.file === f);
    const o = ds.filter((d) => overriding.has(d)).length; const sh = ds.filter((d) => shadowed.includes(d)).length;
    T = [T[0] + rs.length, T[1] + ds.length, T[2] + o, T[3] + sh];
    console.log(`${f.padEnd(20)} ${String(rs.length).padStart(5)}  ${String(ds.length).padStart(5)}  ${String(o).padStart(5)}  ${String(sh).padStart(5)}`);
  }
  console.log(`TOTAL                ${String(T[0]).padStart(5)}  ${String(T[1]).padStart(5)}  ${String(T[2]).padStart(5)} (${(100 * T[2] / T[1]).toFixed(1)}%)  ${String(T[3]).padStart(5)} (${(100 * T[3] / T[1]).toFixed(1)}%)`);
}
if (args.has('--list')) for (const d of shadowed) { const l = shadowedBy(d, d.rule.sels[0]); console.log(`${d.rule.file}: ${d.rule.sels.join(',')} { ${d.prop}: ${d.value} }  <- ${l.rule.file} ${l.value}`); }

function applyEdits(edits) {
  const byFile = {};
  for (const e of edits) (byFile[e.file] ||= []).push(e);
  for (const [f, es] of Object.entries(byFile)) {
    let t = texts[f];
    es.sort((a, b) => b.start - a.start);
    for (const e of es) t = t.slice(0, e.start) + e.text + t.slice(e.end);
    // drop rules left with an empty body, then @media/@supports left empty
    for (let i = 0; i < 3; i++) t = t.replace(/(^|\n)[^{}\n;]*[^{}\s;][^{}\n;]*\{\s*\}[ \t]*(?=\n|$)/g, '$1').replace(/[^{};/]+\{\s*\}/g, (m) => (/^\s*@(media|supports)/.test(m) || !/@/.test(m) ? '' : m));
    t = t.replace(/\{[ \t]+/g, '{ ').replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, '\n\n');
    writeFileSync(join(CSS_DIR, f), t);
  }
}
if (args.has('--remove-shadowed')) {
  const sameRuleFallback = (d) => d.rule.decls.filter((x) => x.prop === d.prop).length > 1;
  const edits = shadowed.filter((d) => d.span && !sameRuleFallback(d)).map((d) => ({ file: d.rule.file, start: d.span[0], end: d.span[1], text: '' }));
  applyEdits(edits);
  console.log(`removed ${edits.length} shadowed declarations`);
}
if (args.has('--fold')) {
  const subject = (s) => { const parts = s.split(/[ >+~]/); const last = parts[parts.length - 1].replace(/::?[\w-]+(\([^)]*\))?/g, ''); return [...last.matchAll(/[.#]?[\w-]+/g)].map((m) => m[0]).filter((t) => t !== '*'); };
  const edits = []; const touched = new Set(); let n = 0;
  for (const l of decls) {
    if (touched.has(l.rule)) continue;
    // earlier rule in an earlier file, identical selector list and conditions, with the same property
    const cand = decls.filter((e) => e.prop === l.prop && e.order < l.order && fileIdx(e.rule.file) < fileIdx(l.rule.file) && e.rule.sels.join(',') === l.rule.sels.join(',') && e.rule.ctx.join('|') === l.rule.ctx.join('|') && e.important === l.important && e.span);
    if (!cand.length || !l.span) continue;
    const e = cand[cand.length - 1];
    if (touched.has(e.rule)) continue;
    const subj = new Set(l.rule.sels.flatMap(subject));
    const between = decls.filter((x) => x.order > e.order && x.order < l.order && x.rule !== l.rule && x.rule !== e.rule && (x.prop === l.prop || x.prop.startsWith(l.prop + '-') || l.prop.startsWith(x.prop + '-')));
    const clash = between.some((x) => x.rule.sels.some((s) => subject(s).some((t) => subj.has(t)) || subject(s).length === 0));
    // also refuse when the later rule's other declarations depend on order with the earlier rule (keep it simple: one decl at a time)
    if (clash) continue;
    edits.push({ file: e.rule.file, start: e.span[0], end: e.span[1], text: `${e.prop}: ${l.value}${l.important ? ' !important' : ''};` });
    edits.push({ file: l.rule.file, start: l.span[0], end: l.span[1], text: '' });
    touched.add(e.rule); touched.add(l.rule); n++;
    console.log(`fold ${l.rule.file} -> ${e.rule.file}: ${l.rule.sels.join(',')} { ${l.prop}: ${e.value} => ${l.value} }`);
  }
  applyEdits(edits);
  console.log(`folded ${n} declarations (run again for more; one per rule pair per pass)`);
}
