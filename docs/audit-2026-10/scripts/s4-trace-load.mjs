// Load trace at 4x CPU (no network throttle): long tasks after FCP and what fills them.
//   BASE=http://127.0.0.1:4642 PAGE=/how-we-work/ node docs/audit-2026-10/scripts/s4-trace-load.mjs
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://127.0.0.1:4642';
const PAGE = process.env.PAGE || '/how-we-work/';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await b.newContext({ viewport: { width: 1350, height: 940 } });
const p = await ctx.newPage();
const cdp = await ctx.newCDPSession(p);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const events = [];
cdp.on('Tracing.dataCollected', (d) => events.push(...d.value));
const done = new Promise((ok) => cdp.once('Tracing.tracingComplete', ok));
await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,v8.execute', transferMode: 'ReportEvents' });
await p.goto(BASE + PAGE, { waitUntil: 'load' });
await p.waitForTimeout(4000);
await cdp.send('Tracing.end'); await done;
const main = events.find((e) => e.name === 'TracingStartedInBrowser') ? null : null;
const tasks = events.filter((e) => e.name === 'RunTask' && e.dur > 50000).sort((a, c) => a.ts - c.ts);
const t0 = Math.min(...events.filter((e) => e.ts > 0).map((e) => e.ts));
const kids = new Set(['Layout', 'UpdateLayoutTree', 'FunctionCall', 'TimerFire', 'FireAnimationFrame', 'EvaluateScript', 'v8.compile', 'ParseHTML', 'Paint', 'ResizeObserver', 'EventDispatch', 'v8.callFunction', 'PrePaint']);
let tbt = 0;
for (const t of tasks) {
  tbt += t.dur / 1000 - 50;
  const inside = events.filter((e) => e.ph === 'X' && e.tid === t.tid && e.ts >= t.ts && e.ts + (e.dur || 0) <= t.ts + t.dur && kids.has(e.name));
  const sum = {}; for (const e of inside) sum[e.name] = (sum[e.name] || 0) + e.dur / 1000;
  const fn = inside.filter((e) => ['FunctionCall', 'EvaluateScript', 'TimerFire', 'FireAnimationFrame'].includes(e.name)).map((e) => `${e.name}:${((e.args && e.args.data && (e.args.data.url || e.args.data.functionName)) || '').replace(/^.*\//, '')}:${Math.round(e.dur / 1000)}`).slice(0, 4);
  console.log(`+${Math.round((t.ts - t0) / 1000)}ms task ${Math.round(t.dur / 1000)}ms  layouts ${inside.filter((e) => e.name === 'Layout').length} (${Math.round(sum.Layout || 0)}ms) style ${Math.round(sum.UpdateLayoutTree || 0)}ms  ${fn.join(' ')}`);
}
console.log(`long tasks ${tasks.length}, blocking ${Math.round(tbt)}ms`);
await b.close();
