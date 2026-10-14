// A/B (in the browser only, server untouched): does text-wrap: balance/pretty drive the first-layout cost?
// Variant B appends `h1,h2,h3,h4,p{text-wrap:wrap!important}` to the stylesheet response via page.route.
// Usage: node docs/audit-2026-10/scripts/perf-ab-textwrap.mjs
import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:4173';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const res = {};
for (const path of ['/', '/what-we-do/', '/case-studies/']) for (let rep = 0; rep < 4; rep++) for (const v of ['A', 'B']) {
  const ctx = await browser.newContext({ viewport: { width: 1350, height: 940 } });
  await ctx.route('**/api/events', (r) => r.fulfill({ status: 204, body: '' }));
  if (v === 'B') await ctx.route('**/assets/site.*.css', async (r) => { const resp = await r.fetch(); const body = (await resp.text()) + '\nh1,h2,h3,h4,p{text-wrap:wrap!important}'; await r.fulfill({ response: resp, body, headers: { ...resp.headers(), 'content-encoding': '' } }); });
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const ev = []; cdp.on('Tracing.dataCollected', (e) => ev.push(...e.value)); const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline', transferMode: 'ReportEvents' });
  await page.goto(BASE + path, { waitUntil: 'load' }); await page.waitForTimeout(800);
  await cdp.send('Tracing.end'); await done;
  const fcp = await page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime);
  const layout = ev.filter((e) => e.name === 'Layout' && e.dur).reduce((s, e) => s + e.dur / 1000, 0);
  const style = ev.filter((e) => e.name === 'UpdateLayoutTree' && e.dur).reduce((s, e) => s + e.dur / 1000, 0);
  (res[`${path} ${v}`] ||= []).push({ fcp: Math.round(fcp), layout: Math.round(layout), style: Math.round(style) });
  await ctx.close();
}
await browser.close();
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
for (const [k, xs] of Object.entries(res)) console.log(k, 'FCP med', med(xs.map((x) => x.fcp)), 'layout med', med(xs.map((x) => x.layout)), 'style med', med(xs.map((x) => x.style)), JSON.stringify(xs));
