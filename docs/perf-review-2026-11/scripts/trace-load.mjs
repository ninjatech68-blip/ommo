// Load trace attribution, BEFORE vs AFTER: mobile 412x823, 4x CPU, no network throttle, load + 2 s.
// Sums main-thread trace events by type, lists forced (JS-initiated) layouts with their script, and paint/raster.
// Usage: node trace-load.mjs [runs=3] -> out/trace-load.json
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
const RUNS = Number(process.argv[2] || 3);
const V = { before: 'http://127.0.0.1:4173', after: 'http://127.0.0.1:4190' };
const PAGES = { home: '/', whatwedo: '/what-we-do/', service: '/what-we-do/campaign-operations/', hww: '/how-we-work/' };
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const res = {};
for (let run = 0; run < RUNS; run++) for (const [k, p] of Object.entries(PAGES)) for (const v of run % 2 ? ['after', 'before'] : ['before', 'after']) {
  const ctx = await b.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });
  await ctx.route('**/api/**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204, body: '' }));
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const events = [];
  cdp.on('Tracing.dataCollected', (e) => events.push(...e.value));
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink.user_timing', transferMode: 'ReportEvents' });
  await page.goto(V[v] + p, { waitUntil: 'load' }); await page.waitForTimeout(2000);
  await cdp.send('Tracing.end'); await done;
  // renderer main thread = thread that has ParseHTML
  const parse = events.find((e) => e.name === 'ParseHTML');
  const main = events.filter((e) => parse && e.pid === parse.pid && e.tid === parse.tid && e.ph === 'X');
  const sum = {}; for (const e of main) { sum[e.name] = (sum[e.name] || 0) + (e.dur || 0) / 1000; }
  const forced = main.filter((e) => e.name === 'Layout' && e.args?.beginData?.stackTrace?.length).map((e) => `${Math.round(e.dur / 1000)}ms ${e.args.beginData.stackTrace[0].url.replace(/.*\//, '')}:${e.args.beginData.stackTrace[0].lineNumber} ${e.args.beginData.stackTrace[0].functionName}`);
  const key = `${v}|${k}`; (res[key] ||= []).push({ run, Layout: Math.round(sum.Layout || 0), Style: Math.round((sum.UpdateLayoutTree || 0) + (sum.RecalculateStyles || 0)), Paint: Math.round(sum.Paint || 0), Parse: Math.round(sum.ParseHTML || 0), Script: Math.round((sum.EvaluateScript || 0) + (sum.FunctionCall || 0)), PrePaint: Math.round(sum.PrePaint || 0), Layerize: Math.round(sum.Layerize || 0), layouts: main.filter((e) => e.name === 'Layout').length, forced });
  console.log(key, JSON.stringify(res[key].at(-1)));
  await ctx.close();
}
writeFileSync(join(OUT, 'trace-load.json'), JSON.stringify(res, null, 1));
await b.close();
