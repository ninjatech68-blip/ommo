// Diagnose interaction latency: trace a desktop menu open, offer click and mobile drawer open with CPU throttling,
// and list the main-thread work (style, layout, paint, script) between input and the next frame.
// Usage: node docs/audit-2026-10/scripts/perf-trace-interaction.mjs
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { clickOffer } from './offer-click.mjs';
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out'); mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:4173';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });

async function trace(name, { mobile = false, cpu = 4, path = '/', prep, act }) {
  const ctx = await browser.newContext(mobile ? { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true } : { viewport: { width: 1350, height: 940 } });
  await ctx.route('**/api/events', (r) => r.fulfill({ status: 204, body: '' }));
  const page = await ctx.newPage();
  await page.goto(BASE + path, { waitUntil: 'load' });
  await page.waitForTimeout(3000);
  if (prep) await prep(page);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const events = [];
  cdp.on('Tracing.dataCollected', (e) => events.push(...e.value));
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink.user_timing', transferMode: 'ReportEvents' });
  await act(page);
  await page.waitForTimeout(1500);
  await cdp.send('Tracing.end'); await done;
  // Renderer main thread = thread with most RunTask events in the renderer.
  const counts = {};
  for (const e of events) if (e.name === 'RunTask' || e.name === 'ThreadControllerImpl::RunTask') counts[`${e.pid}:${e.tid}`] = (counts[`${e.pid}:${e.tid}`] || 0) + (e.dur || 0);
  const main = events.find((e) => e.name === 'thread_name' && e.args?.name === 'CrRendererMain');
  const key = main ? `${main.pid}:${main.tid}` : Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  const mt = events.filter((e) => `${e.pid}:${e.tid}` === key && e.ph === 'X' && e.dur);
  const totals = {};
  for (const e of mt) if (['UpdateLayoutTree', 'Layout', 'Paint', 'PrePaint', 'Layerize', 'Commit', 'FunctionCall', 'EventDispatch', 'ParseAuthorStyleSheet', 'HitTest', 'UpdateLayer', 'CompositeLayers', 'IntersectionObserverController::computeIntersections', 'v8.callFunction', 'TimerFire', 'FireAnimationFrame'].includes(e.name)) {
    totals[e.name] ||= { n: 0, ms: 0, max: 0 }; totals[e.name].n++; totals[e.name].ms += e.dur / 1000; totals[e.name].max = Math.max(totals[e.name].max, e.dur / 1000);
  }
  const styleArgs = mt.filter((e) => e.name === 'UpdateLayoutTree').map((e) => ({ ms: +(e.dur / 1000).toFixed(1), elements: e.args?.elementCount ?? e.args?.data?.elementCount }));
  const evd = mt.filter((e) => e.name === 'EventDispatch').map((e) => ({ type: e.args?.data?.type, ms: +(e.dur / 1000).toFixed(1) })).filter((x) => x.ms > 1);
  const gpu = events.filter((e) => e.ph === 'X' && /Raster|GPUTask|DrawFrame/.test(e.name)).reduce((s, e) => s + (e.dur || 0) / 1000, 0);
  const res = { name, cpu, totals: Object.fromEntries(Object.entries(totals).map(([k, v]) => [k, { n: v.n, ms: +v.ms.toFixed(1), max: +v.max.toFixed(1) }])), styleRecalcs: styleArgs.slice(0, 12), eventDispatch: evd.slice(0, 12), offMainRasterMs: +gpu.toFixed(1) };
  await ctx.close();
  return res;
}

const out = [];
for (const cpu of [1, 4]) {
  out.push(await trace('desktop menu open /', { cpu, act: (p) => p.click('[data-mega]') }));
  out.push(await trace('desktop offer click /what-we-do/', { cpu, path: '/what-we-do/', prep: async (p) => { await p.locator('button.offer__trigger').nth(1).scrollIntoViewIfNeeded(); await p.waitForTimeout(800); }, act: (p) => clickOffer(p, 1) }));
}
for (const cpu of [1, 6]) out.push(await trace('mobile drawer open /', { mobile: true, cpu, act: (p) => p.tap('[data-dialog-open="drawer"]') }));
await browser.close();
writeFileSync(join(OUT, 'perf-trace-interaction.json'), JSON.stringify(out, null, 1));
for (const r of out) console.log(JSON.stringify(r));
