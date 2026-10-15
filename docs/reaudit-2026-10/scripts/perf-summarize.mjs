// Re-audit copy (15 Oct 2026): summarise docs/reaudit-2026-10/scripts/out/perf-runs.jsonl (adds machine CPU % per cell).
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
const all = readFileSync(join(OUT, 'perf-runs.jsonl'), 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const g = {}; for (const r of all) (g[`${r.dev}|${r.net}|${r.path}`] ||= []).push(r);
const s = (x) => (x == null ? '-' : (x / 1000).toFixed(2));
console.log('| Config | Page | LCP med (min-max) s | FCP s | SI s | TBT ms (pre-FCP blocking) | CLS load | CLS scroll | KB | Req | LCP element |');
for (const [k, rs] of Object.entries(g)) {
  const [dev, net, path] = k.split('|'); const r0 = rs.find((r) => r.run === 0) || rs[0];
  const lc = rs.map((r) => r.lcp);
  const si = rs.find((r) => r.speedIndex != null)?.speedIndex;
  console.log(`| ${dev} ${net} | ${path} | ${s(med(lc))} (${s(Math.min(...lc))}-${s(Math.max(...lc))}) | ${s(med(rs.map((r) => r.fcp)))} | ${s(si)} | ${med(rs.map((r) => r.tbt))} (${med(rs.map((r) => r.blockingAll))}) | ${med(rs.map((r) => r.clsLoad)).toFixed(3)} | ${r0.clsScroll?.toFixed(3)} | ${Math.round(med(rs.map((r) => r.bytes)) / 1024)} | ${med(rs.map((r) => r.requests))} | ${r0.lcpEl} | cpu ${rs.map((r) => r.machineCpu).join('/')} |`);
}
console.log('\nInteractions (run 0):');
for (const [k, rs] of Object.entries(g)) { const r0 = rs.find((r) => r.run === 0); if (!r0?.interactions) continue; const i = r0.interactions; console.log(k, Object.entries(i).map(([n, v]) => `${n}=${v && v.median != null ? `med ${v.median} [${v.samples}] worst ${v.worst?.d}(${v.worst?.ev} in${v.worst?.inDelay}/proc${v.worst?.proc}/pres${v.worst?.pres})` : JSON.stringify(v)}`).join(' ; ')); }
console.log('\nScroll frames + shifts:');
for (const [k, rs] of Object.entries(g)) { const r0 = rs.find((r) => r.run === 0); console.log(k, JSON.stringify(r0.scrollFrames), 'scrollLT', r0.scrollLongTasks, 'longest', r0.scrollLongestTask, 'shiftsLoad', JSON.stringify(r0.shiftsLoad).slice(0, 300), 'shiftsScroll', JSON.stringify(r0.shiftsScroll).slice(0, 300)); }
console.log('\nBytes by type (run 0):');
for (const [k, rs] of Object.entries(g)) { const r0 = rs.find((r) => r.run === 0); console.log(k, Object.entries(r0.byType).map(([t, v]) => `${t}:${v.n}/${Math.round(v.bytes / 1024)}KB`).join(' '), r0.encodings.join(','), r0.reqList.filter((q) => q.type === 'Media').map((q) => `${q.u} ${q.s} ${q.b}`).join(' ')); }
