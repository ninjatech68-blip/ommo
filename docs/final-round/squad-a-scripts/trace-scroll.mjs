// Squad A: main-thread breakdown while wheel-scrolling a section at 4x CPU (1440x900).
//   node trace-scroll.mjs <base-url> <path> <selector>
// Sums trace event self-time by type on the renderer main thread during the scroll.
import { chromium } from 'playwright-core';
const [BASE, PATH, SEL] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
await page.goto(BASE + PATH, { waitUntil: 'load' }); await page.waitForTimeout(1500);
const box = await page.evaluate((s) => { const e = document.querySelector(s); const r = e.getBoundingClientRect(); return { top: r.top + scrollY, h: e.offsetHeight }; }, SEL);
await page.evaluate((y) => window.scrollTo(0, y), Math.max(0, box.top - 300)); await page.waitForTimeout(500);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline'] });
for (let y = 0; y < box.h + 300; y += 120) { await page.mouse.wheel(0, 120); await page.waitForTimeout(40); }
await page.waitForTimeout(300);
const buf = await browser.stopTracing();
const ev = JSON.parse(buf.toString()).traceEvents;
const main = ev.find((e) => e.name === 'thread_name' && e.args.name === 'CrRendererMain');
const tid = main && main.tid;
const sum = {}; const cnt = {};
for (const e of ev) if (e.tid === tid && e.ph === 'X' && ['Layout', 'UpdateLayoutTree', 'Paint', 'PrePaint', 'Layerize', 'FunctionCall', 'EventDispatch', 'HitTest', 'UpdateLayer', 'Commit', 'ScrollLayer', 'RunTask'].includes(e.name)) { sum[e.name] = (sum[e.name] || 0) + (e.dur || 0) / 1000; cnt[e.name] = (cnt[e.name] || 0) + 1; }
console.log(JSON.stringify({ path: PATH, ms: Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, Math.round(v)])), count: cnt }));
await browser.close();
