// Scroll trace attribution on the service page (and home), BEFORE vs AFTER: desktop 1350x940, 4x CPU.
// Same wheel pattern as scroll.mjs, over the same absolute range (0 -> 4,000 px) on both versions.
// Sums renderer-main and raster-thread trace events by type.  Usage: node trace-scroll.mjs [runs=2]
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
const RUNS = Number(process.argv[2] || 2);
const V = { before: 'http://127.0.0.1:4173', after: 'http://127.0.0.1:4190' };
const PAGES = { service: '/what-we-do/campaign-operations/', home: '/' };
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const res = {};
for (let run = 0; run < RUNS; run++) for (const [k, p] of Object.entries(PAGES)) for (const v of run % 2 ? ['after', 'before'] : ['before', 'after']) {
  const ctx = await b.newContext({ viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1 });
  await ctx.route('**/api/**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204, body: '' }));
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  await page.goto(V[v] + p, { waitUntil: 'load' }); await page.waitForTimeout(2000);
  await page.locator('[data-consent-choice]').first().click({ timeout: 1000 }).catch(() => {});
  await page.waitForTimeout(500);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await page.mouse.move(675, 470);
  const events = [];
  cdp.on('Tracing.dataCollected', (e) => events.push(...e.value));
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,cc,gpu,benchmark', transferMode: 'ReportEvents' });
  await page.evaluate(() => { window.__gaps = []; let last = performance.now(); window.__run = true; const loop = (t) => { window.__gaps.push(t - last); last = t; if (window.__run) requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
  for (let y = 0; y < 4000; y += 100) { await page.mouse.wheel(0, 100); await page.waitForTimeout(16); }
  await page.waitForTimeout(600);
  const fr = await page.evaluate(() => { window.__run = false; const x = window.__gaps.slice(2); return { fps: +(1000 * x.length / x.reduce((a, b) => a + b, 0)).toFixed(1), over33: x.filter((v) => v > 33.4).length }; });
  await cdp.send('Tracing.end'); await done;
  const names = {}; for (const e of events) if (e.ph === 'M' && e.name === 'thread_name') names[`${e.pid}:${e.tid}`] = e.args.name;
  const parse = events.find((e) => e.name === 'RunTask' && names[`${e.pid}:${e.tid}`] === 'CrRendererMain');
  const rp = parse?.pid;
  const sum = {};
  for (const e of events) {
    if (e.ph !== 'X' || e.pid !== rp) continue;
    const th = names[`${e.pid}:${e.tid}`] || '';
    const T = th === 'CrRendererMain' ? 'main' : /Raster|CompositorTileWorker/.test(th) ? 'raster' : th === 'Compositor' ? 'comp' : null;
    if (!T) continue;
    if (!['Layout', 'UpdateLayoutTree', 'Paint', 'PrePaint', 'Layerize', 'RasterTask', 'FunctionCall', 'EvaluateScript', 'HitTest', 'ScrollLayer', 'IntersectionObserverController::computeIntersections', 'Commit'].includes(e.name)) continue;
    const key = `${T}:${e.name}`; sum[key] = (sum[key] || 0) + e.dur / 1000;
  }
  for (const kk in sum) sum[kk] = Math.round(sum[kk]);
  const key = `${v}|${k}`; (res[key] ||= []).push({ run, ...fr, ...sum });
  console.log(key, JSON.stringify(res[key].at(-1)));
  await ctx.close();
}
writeFileSync(join(OUT, 'trace-scroll.json'), JSON.stringify(res, null, 1));
await b.close();
