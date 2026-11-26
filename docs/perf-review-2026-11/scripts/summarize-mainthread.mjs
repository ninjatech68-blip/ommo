// Summarise out/mainthread-raw.jsonl (median of runs). Usage: node summarize-mainthread.mjs
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const rows = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'out', 'mainthread-raw.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const med = (a) => { a = a.slice().sort((x, y) => x - y); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
console.log('runs', rows.length, 'machine cpu min/med/max', Math.min(...rows.map((r) => r.machineCpu)), med(rows.map((r) => r.machineCpu)), Math.max(...rows.map((r) => r.machineCpu)));
for (const p of ['home', 'whatwedo', 'service', 'hww', 'industry', 'cases', 'case', 'contact', '*']) {
  const o = [p];
  for (const k of ['fcp', 'layoutMs', 'layouts', 'styleMs', 'scriptMs', 'taskMs', 'nodes']) {
    const f = (v) => med(rows.filter((r) => (p === '*' || r.page === p) && r.version === v).map((r) => r[k]));
    o.push(`${k} ${f('before')}→${f('after')}`);
  }
  console.log(o.join(' | '));
}
