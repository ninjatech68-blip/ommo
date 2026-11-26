// Main-thread cost at load with the network taken out: mobile 412x823, 4x CPU, no network throttle,
// 5 interleaved runs per page and version. Reports FCP and Chrome's cumulative Layout / RecalcStyle /
// Script / Task durations (CDP Performance.getMetrics, throttled ms) at load + 2 s.
// Usage: node mainthread.mjs [runs=5] -> out/mainthread-raw.jsonl
// After-fixes re-run (27 Nov 2026): env PERF_VERSIONS='{"fixed":"http://127.0.0.1:4186"}' replaces the version map and PERF_TAG=x writes *-x.jsonl.
import { chromium } from 'playwright-core';
import { appendFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cpus } from 'node:os';
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
const RUNS = Number(process.argv[2] || 5);
const V = process.env.PERF_VERSIONS ? JSON.parse(process.env.PERF_VERSIONS) : { before: 'http://127.0.0.1:4173', after: 'http://127.0.0.1:4190' };
const PAGES_ALL = { home: '/', whatwedo: '/what-we-do/', service: '/what-we-do/campaign-operations/', hww: '/how-we-work/', industry: '/who-we-serve/pharmaceuticals/', cases: '/case-studies/', case: '/case-studies/oncology-co-commercialized-launch/', contact: '/contact/' };
const PAGES = process.env.PERF_PAGES ? Object.fromEntries(Object.entries(PAGES_ALL).filter(([k]) => process.env.PERF_PAGES.split(',').includes(k))) : PAGES_ALL;
const snap = () => cpus().reduce((a, c) => { const t = Object.values(c.times).reduce((x, y) => x + y, 0); a.t += t; a.i += c.times.idle; return a; }, { t: 0, i: 0 });
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
for (let run = 0; run < RUNS; run++) for (const [k, p] of Object.entries(PAGES)) for (const v of (run % 2 ? Object.keys(V).reverse() : Object.keys(V))) {
  const ctx = await b.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });
  await ctx.route('**/api/**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204, body: '' }));
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await cdp.send('Performance.enable');
  const s0 = snap();
  await page.goto(V[v] + p, { waitUntil: 'load' }); await page.waitForTimeout(2000);
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const fcp = await page.evaluate(() => (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime);
  const s1 = snap();
  const r = { run, page: k, version: v, fcp: Math.round(fcp), layoutMs: Math.round(m.LayoutDuration * 1000), layouts: m.LayoutCount, styleMs: Math.round(m.RecalcStyleDuration * 1000), styles: m.RecalcStyleCount, scriptMs: Math.round(m.ScriptDuration * 1000), taskMs: Math.round(m.TaskDuration * 1000), nodes: m.Nodes, machineCpu: Math.round(100 * (1 - (s1.i - s0.i) / (s1.t - s0.t))) };
  appendFileSync(join(OUT, `mainthread-raw${process.env.PERF_TAG ? '-' + process.env.PERF_TAG : ''}.jsonl`), JSON.stringify(r) + '\n');
  await ctx.close();
}
await b.close();
