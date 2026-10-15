// Trace the offer-track scroll at 4x CPU and list what fills the long frames.
//   BASE=http://127.0.0.1:4642 node docs/audit-2026-10/scripts/s4-trace-offer.mjs [/path]
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://127.0.0.1:4642';
const PATH = process.argv[2] || '/';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await b.newContext({ viewport: { width: 1350, height: 940 } });
const p = await ctx.newPage();
const cdp = await ctx.newCDPSession(p);
await p.goto(BASE + PATH, { waitUntil: 'load' });
await p.waitForSelector('[data-offer][data-offer-ready]');
await p.waitForTimeout(1500);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const y = await p.evaluate(() => { const t = document.querySelector('[data-offer-track]'); const y0 = t.getBoundingClientRect().top + scrollY - 200; window.scrollTo(0, y0); return [y0, y0 + t.offsetHeight]; });
await p.waitForTimeout(500);
const events = [];
cdp.on('Tracing.dataCollected', (d) => events.push(...d.value));
const done = new Promise((ok) => cdp.once('Tracing.tracingComplete', ok));
await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' });
await p.evaluate(async ([y0, y1]) => { for (let yy = y0; yy <= y1; yy += 40) { window.scrollTo(0, yy); await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 0))); } }, y);
await cdp.send('Tracing.end'); await done;
const tasks = events.filter((e) => e.name === 'RunTask' && e.dur > 50000);
const kids = ['Layout', 'UpdateLayoutTree', 'Paint', 'PrePaint', 'Layerize', 'FunctionCall', 'EventDispatch', 'HitTest', 'IntersectionObserverController::computeIntersections', 'FireAnimationFrame', 'ParseHTML', 'RecalculateStyles', 'UpdateLayerTree', 'Commit'];
const agg = {};
for (const t of tasks) {
  const inside = events.filter((e) => e.ph === 'X' && e.tid === t.tid && e.ts >= t.ts && e.ts + (e.dur || 0) <= t.ts + t.dur && kids.includes(e.name));
  for (const e of inside) agg[e.name] = (agg[e.name] || 0) + e.dur / 1000;
  const lay = inside.filter((e) => e.name === 'Layout').map((e) => `${Math.round(e.dur / 1000)}ms(${(e.args && e.args.beginData && e.args.beginData.dirtyObjects) || '?'} dirty)`);
  const sty = inside.filter((e) => e.name === 'UpdateLayoutTree').map((e) => `${Math.round(e.dur / 1000)}ms(${(e.args && e.args.elementCount) || '?'} el)`);
  console.log(`task ${Math.round(t.dur / 1000)}ms  layout ${lay.join(',')}  style ${sty.join(',')}`);
}
console.log('long tasks', tasks.length, 'totals ms', Object.fromEntries(Object.entries(agg).map(([k, v]) => [k, Math.round(v)])));
await b.close();
