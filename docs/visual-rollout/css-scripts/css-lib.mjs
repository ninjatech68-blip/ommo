// CSS consolidation (Nov 2026): a small CSS parser for the audit scripts (no dependencies; no CSS nesting in this repo).
// parse(text) -> items: { type: 'comment'|'rule'|'at', start, end, prelude, body, decls, children, ctx }
//   rule: prelude = selector list, decls = [{ prop, value, important }]
//   at:   name (media, supports, keyframes, font-face), children for media/supports (nested rules)
export function parse(text, ctx = [], offset = 0, src = text) {
  const items = [];
  let i = 0;
  const n = text.length;
  while (i < n) {
    const c = text[i];
    if (/\s/.test(c)) { i++; continue; }
    if (text.startsWith('/*', i)) { const e = text.indexOf('*/', i + 2) + 2; items.push({ type: 'comment', start: offset + i, end: offset + e, text: text.slice(i, e) }); i = e; continue; }
    // prelude up to { or ;
    let j = i, quote = null;
    while (j < n) {
      const d = text[j];
      if (quote) { if (d === '\\') j++; else if (d === quote) quote = null; }
      else if (d === '"' || d === "'") quote = d;
      else if (text.startsWith('/*', j)) { j = text.indexOf('*/', j + 2) + 1; }
      else if (d === '{' || d === ';') break;
      j++;
    }
    const prelude = text.slice(i, j).replace(/\/\*[\s\S]*?\*\//g, '').trim();
    if (text[j] === ';') { items.push({ type: 'at', name: prelude.slice(1).split(/[\s(]/)[0], prelude, start: offset + i, end: offset + j + 1, ctx }); i = j + 1; continue; }
    // matching brace
    let k = j + 1, depth = 1; quote = null;
    while (k < n && depth) {
      const d = text[k];
      if (quote) { if (d === '\\') k++; else if (d === quote) quote = null; }
      else if (d === '"' || d === "'") quote = d;
      else if (text.startsWith('/*', k)) { k = text.indexOf('*/', k + 2) + 1; }
      else if (d === '{') depth++;
      else if (d === '}') depth--;
      k++;
    }
    const body = text.slice(j + 1, k - 1);
    if (prelude.startsWith('@')) {
      const name = prelude.slice(1).split(/[\s(]/)[0];
      const it = { type: 'at', name, prelude, start: offset + i, end: offset + k, bodyStart: offset + j + 1, ctx };
      if (name === 'media' || name === 'supports') it.children = parse(body, [...ctx, prelude], offset + j + 1, src);
      items.push(it);
    } else {
      items.push({ type: 'rule', prelude, selectors: splitTop(prelude, ','), start: offset + i, end: offset + k, preludeStart: offset + i, preludeEnd: offset + j, decls: parseDecls(body), body, ctx });
    }
    i = k;
  }
  return items;
}
export function splitTop(s, sep) {
  const out = []; let depth = 0, cur = '', quote = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) { cur += c; if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'") { quote = c; cur += c; continue; }
    if (c === '(' || c === '[') depth++;
    if (c === ')' || c === ']') depth--;
    if (c === sep && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
export function parseDecls(body) {
  return splitTop(body.replace(/\/\*[\s\S]*?\*\//g, ''), ';').map((d) => {
    const m = d.match(/^\s*([-\w]+)\s*:\s*([\s\S]*)$/);
    if (!m) return null;
    let value = m[2].trim(); let important = false;
    if (/!\s*important\s*$/i.test(value)) { important = true; value = value.replace(/!\s*important\s*$/i, '').trim(); }
    return { prop: m[1].toLowerCase(), value, important };
  }).filter(Boolean);
}
export function walk(items, fn) { for (const it of items) { fn(it); if (it.children) walk(it.children, fn); } }
// Class names, ids and attribute names a selector REQUIRES (tokens inside :not() are not required;
// tokens inside :is()/:where()/:has() are reported separately as "optional").
export function selectorTokens(sel) {
  const stripped = stripFuncs(sel, ['not']);
  const opt = [];
  const req = stripFuncs(stripped, ['is', 'where', 'has', 'nth-child', 'nth-of-type'], opt);
  const grab = (s) => ({
    classes: [...s.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]),
    ids: [...s.matchAll(/#(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]),
    attrs: [...s.matchAll(/\[\s*([\w-]+)/g)].map((m) => m[1]),
  });
  return { req: grab(req.replace(/\[[^\]]*\]/g, (m) => m.replace(/\.[\w-]+/g, ''))), opt: opt.map((o) => o) };
}
function stripFuncs(sel, names, collect) {
  let out = '';
  for (let i = 0; i < sel.length; i++) {
    const m = sel.slice(i).match(new RegExp(`^:(${names.join('|')})\\(`));
    if (m) {
      let depth = 1, k = i + m[0].length;
      while (k < sel.length && depth) { if (sel[k] === '(') depth++; else if (sel[k] === ')') depth--; k++; }
      if (collect) collect.push({ fn: m[1], inner: sel.slice(i + m[0].length, k - 1) });
      out += m[1] === 'not' ? '' : ':' + m[1] + '()';
      i = k - 1; continue;
    }
    out += sel[i];
  }
  return out;
}
