// Main-thread cost of one figure's fade at 4x CPU: scroll the home figure into view in one jump, trace 2 s,
// list RunTasks > 16 ms with their Paint / style / layout share. Usage: PERF_VERSIONS='{...}' node fade-cost.mjs [path=/] [runs=2]
import { chromium } from 'playwright-core';
const V = JSON.parse(process.env.PERF_VERSIONS); const path = process.argv[2] || '/'; const RUNS = Number(process.argv[3] || 2);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
for (let run = 0; run < RUNS; run++) for (const [v, base] of (run % 2 ? Object.entries(V).reverse() : Object.entries(V))) {
  const ctx = await b.newContext({ viewport: { width: 1350, height: 940 } });
  await ctx.route('**/api/**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204, body: '' }));
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
  await p.goto(base + path, { waitUntil: 'load' }); await p.waitForTimeout(2500);
  await p.locator('[data-consent-choice]').first().click({ timeout: 1000 }).catch(() => {});
  const y = await p.evaluate(() => { const f = document.querySelector('figure[data-k-draw]'); return f.getBoundingClientRect().top + scrollY - 300; });
  await p.evaluate((t) => scrollTo(0, t - 1200), y); await p.waitForTimeout(800);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const ev = []; cdp.on('Tracing.dataCollected', (e) => ev.push(...e.value)); const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' });
  await p.evaluate((t) => scrollTo(0, t), y);
  await p.waitForTimeout(2000);
  await cdp.send('Tracing.end'); await done;
  const X = ev.filter((e) => e.ph === 'X' && e.dur);
  const tid = Object.entries(X.filter((e) => e.name === 'UpdateLayoutTree' || e.name === 'Paint').reduce((a, e) => (a[e.tid] = (a[e.tid] || 0) + 1, a), {})).sort((a, c) => c[1] - a[1])[0][0];
  const mt = X.filter((e) => String(e.tid) === tid);
  const tasks = mt.filter((e) => e.name === 'RunTask' && e.dur > 16000);
  const sum = (n) => Math.round(mt.filter((e) => e.name === n).reduce((s, e) => s + e.dur / 1000, 0));
  const inside = (L, n) => Math.round(mt.filter((e) => e.name === n && e.ts >= L.ts && e.ts <= L.ts + L.dur).reduce((s, e) => s + e.dur / 1000, 0));
  console.log(`${v} run${run}: tasks>16ms ${tasks.map((L) => `${Math.round(L.dur / 1000)}(P${inside(L, 'Paint')} S${inside(L, 'UpdateLayoutTree')} L${inside(L, 'Layout')} PP${inside(L, 'PrePaint')} Lz${inside(L, 'Layerize')})`).join(' ')} | totals Paint ${sum('Paint')} Style ${sum('UpdateLayoutTree')} Layout ${sum('Layout')} PrePaint ${sum('PrePaint')} Layerize ${sum('Layerize')} Commit ${sum('Commit')}`);
  await ctx.close();
}
await b.close(); process.exit(0);
