// Which code forces layout before first paint? Records Layout / UpdateLayoutTree trace events with their JS stacks (1x CPU).
// Usage: node docs/audit-2026-10/scripts/perf-trace-layout.mjs [path=/]
import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:4173';
const path = '/' + (process.argv[2] || '').replace(/^\/+/, '');
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const [dev, opt] of [['desktop', { viewport: { width: 1350, height: 940 } }], ['mobile', { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true }]]) {
  const ctx = await browser.newContext(opt);
  await ctx.route('**/api/events', (r) => r.fulfill({ status: 204, body: '' }));
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  const ev = []; cdp.on('Tracing.dataCollected', (e) => ev.push(...e.value)); const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.stack', transferMode: 'ReportEvents' });
  await page.goto(BASE + path, { waitUntil: 'load' }); await page.waitForTimeout(1000);
  await cdp.send('Tracing.end'); await done;
  const fcp = await page.evaluate(() => (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime);
  const nav = ev.find((e) => e.name === 'navigationStart') || ev.find((e) => e.name === 'ResourceSendRequest');
  const lay = ev.filter((e) => (e.name === 'Layout' || e.name === 'UpdateLayoutTree') && e.dur > 1000).map((e) => ({ name: e.name, at: Math.round((e.ts - nav.ts) / 1000), ms: +(e.dur / 1000).toFixed(1), objs: e.args?.beginData?.totalObjects, stack: (e.args?.beginData?.stackTrace || e.args?.stackTrace || []).slice(0, 3).map((f) => `${f.functionName || '(anon)'}@${(f.url || '').replace(BASE, '')}:${f.lineNumber}`).join(' < ') }));
  console.log(dev, path, 'FCP', Math.round(fcp)); for (const l of lay) console.log('  ', JSON.stringify(l));
  await ctx.close();
}
await browser.close();
