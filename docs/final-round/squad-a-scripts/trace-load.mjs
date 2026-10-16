// Squad A: what the long tasks during load are made of. node trace-load.mjs <base-url> <path> [cpu=4]
// Desktop 1350x940, Fast 4G, cold cache. For each main-thread task > 50 ms: its start, length and the time by child event type.
import { chromium } from 'playwright-core';
const [BASE, PATH, CPU = '4'] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await browser.newContext({ viewport: { width: 1350, height: 940 } });
const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 165, downloadThroughput: 9000 * 128, uploadThroughput: 1500 * 128 });
await cdp.send('Emulation.setCPUThrottlingRate', { rate: +CPU });
await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink.user_timing'] });
await page.goto(BASE + PATH, { waitUntil: 'load' }); await page.waitForTimeout(4000);
const ev = JSON.parse((await browser.stopTracing()).toString()).traceEvents;
const tids = new Set(ev.filter((e) => e.name === 'thread_name' && e.args.name === 'CrRendererMain').map((e) => `${e.pid}:${e.tid}`));
const onMain = ev.filter((e) => tids.has(`${e.pid}:${e.tid}`) && e.ph === 'X');
const t0 = Math.min(...onMain.map((e) => e.ts));
const tasks = onMain.filter((e) => e.name === 'RunTask' && e.dur > 50000);
for (const t of tasks) {
  const kids = {};
  for (const e of onMain) if (e !== t && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && e.tid === t.tid && ['Layout', 'UpdateLayoutTree', 'Paint', 'PrePaint', 'Layerize', 'ParseHTML', 'EvaluateScript', 'FunctionCall', 'ParseAuthorStyleSheet', 'v8.compile', 'TimerFire', 'Commit'].includes(e.name)) kids[e.name] = (kids[e.name] || 0) + Math.round(e.dur / 1000);
  console.log(`task @${Math.round((t.ts - t0) / 1000)}ms ${Math.round(t.dur / 1000)}ms`, JSON.stringify(kids));
}
await browser.close();
