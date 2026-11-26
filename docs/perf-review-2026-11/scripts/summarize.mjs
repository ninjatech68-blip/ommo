// Summarise out/lab-raw.jsonl and out/scroll-raw.jsonl into Markdown tables (median of runs).
// Usage: node docs/perf-review-2026-11/scripts/summarize.mjs > out/summary.md
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
const rows = readFileSync(join(OUT, 'lab-raw.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const PAGES = ['home', 'whatwedo', 'service', 'hww', 'industry', 'cases', 'case', 'contact'];
const CFGS = ['desktop', 'mobile-fast4g', 'mobile-slow4g'];
const get = (v, c, p) => rows.filter((r) => r.version === v && r.cfg === c && r.page === p);
const kb = (b) => (b / 1024).toFixed(1);
const d = (a, b, unit = '', dp = 0) => { if (a == null || b == null) return '–'; const x = b - a; const pct = a ? ` (${x >= 0 ? '+' : ''}${Math.round(100 * x / a)}%)` : ''; return `${x >= 0 ? '+' : ''}${x.toFixed(dp)}${unit}${pct}`; };
const cpuAll = rows.map((r) => r.machineCpu);
console.log(`Loads: ${rows.length}. Machine CPU during loads: min ${Math.min(...cpuAll)}%, median ${med(cpuAll)}%, max ${Math.max(...cpuAll)}%.\n`);
for (const c of CFGS) {
  console.log(`\n### ${c}\n\n| Page | FCP ms B → A | LCP ms B → A | TBT ms B → A | CLS B → A | KB B → A | Req B → A | DOM B → A | CPU% B/A |\n|---|---|---|---|---|---|---|---|---|`);
  for (const p of PAGES) {
    const B = get('before', c, p), A = get('after', c, p);
    const m = (rs, k) => med(rs.map((r) => r[k]));
    const f = (k, dp = 0) => `${m(B, k)?.toFixed(dp)} → ${m(A, k)?.toFixed(dp)} (${d(m(B, k), m(A, k), '', dp).replace(/ \(.*/, '')})`;
    console.log(`| ${p} | ${f('fcp')} | ${f('lcp')} | ${f('tbt')} | ${m(B, 'cls')?.toFixed(3)} → ${m(A, 'cls')?.toFixed(3)} | ${kb(m(B, 'bytes'))} → ${kb(m(A, 'bytes'))} (${d(m(B, 'bytes') / 1024, m(A, 'bytes') / 1024, '', 1)}) | ${m(B, 'requests')} → ${m(A, 'requests')} | ${m(B, 'dom')} → ${m(A, 'dom')} | ${m(B, 'machineCpu')}/${m(A, 'machineCpu')} |`);
  }
}
// bytes per type (mobile-fast4g, run medians)
console.log('\n### Transfer by resource type (KB, median; desktop unthrottled, which includes the home video)\n');
const TYPES = ['Document', 'Stylesheet', 'Script', 'Font', 'Image', 'Media', 'Other'];
for (const c of ['desktop', 'mobile-fast4g']) {
  console.log(`\n${c}\n\n| Page | ${TYPES.map((t) => `${t} B → A`).join(' | ')} |\n|---|${TYPES.map(() => '---').join('|')}|`);
  for (const p of PAGES) {
    const cell = (t) => { const b = med(get('before', c, p).map((r) => r.byType[t]?.bytes || 0)), a = med(get('after', c, p).map((r) => r.byType[t]?.bytes || 0)); return `${kb(b)} → ${kb(a)}`; };
    console.log(`| ${p} | ${TYPES.map(cell).join(' | ')} |`);
  }
}
console.log('\n### LCP element, SVG and fonts (first run)\n\n| Page | cfg | LCP el B | LCP el A | SVG nodes B → A (hidden) | fonts B | fonts A |\n|---|---|---|---|---|---|---|');
for (const c of CFGS) for (const p of PAGES) {
  const B = get('before', c, p)[0], A = get('after', c, p)[0]; if (!B || !A) continue;
  console.log(`| ${p} | ${c} | ${B.lcpEl} | ${A.lcpEl} | ${B.svgNodes} (${B.svgNodesHidden}) → ${A.svgNodes} (${A.svgNodesHidden}) | ${[...new Set(B.fonts)].length} | ${[...new Set(A.fonts)].length} |`);
}
if (existsSync(join(OUT, 'scroll-raw.jsonl'))) {
  const s = readFileSync(join(OUT, 'scroll-raw.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  console.log(`\n### Scroll (median of runs). Machine CPU ${Math.min(...s.map((r) => r.machineCpu))}–${Math.max(...s.map((r) => r.machineCpu))}%, median ${med(s.map((r) => r.machineCpu))}%\n\n| Target | CPU× | fps B → A | p95 frame ms B → A | frames > 33 ms B → A | long-task ms B → A |\n|---|---|---|---|---|---|`);
  for (const t of ['home-panels', 'hww-assembly', 'service-diagram', 'home-full']) for (const cpu of [1, 4]) {
    const B = s.filter((r) => r.target === t && r.cpu === cpu && r.version === 'before'), A = s.filter((r) => r.target === t && r.cpu === cpu && r.version === 'after');
    const m = (rs, k) => med(rs.map((r) => r[k]));
    console.log(`| ${t} | ${cpu} | ${m(B, 'fps')} → ${m(A, 'fps')} | ${m(B, 'p95')} → ${m(A, 'p95')} | ${m(B, 'over33')} → ${m(A, 'over33')} | ${m(B, 'ltMs')} → ${m(A, 'ltMs')} |`);
  }
}
