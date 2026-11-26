// Forced (synchronous) layouts and style recalcs caused by script at startup: Layout / UpdateLayoutTree trace events
// that carry a JS stack trace. Mobile 412 and desktop 1350, 4x CPU. Usage: PERF_VERSIONS='{"a":"url"}' node forced-layout.mjs [path]
import { chromium } from 'playwright-core';
const path = process.argv[2] || '/what-we-do/campaign-operations/';
const V = JSON.parse(process.env.PERF_VERSIONS);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
for (const [dk, dev] of Object.entries({ desktop: { viewport: { width: 1350, height: 940 } }, mobile: { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true } }))
  for (const [v, base] of Object.entries(V)) {
    const ctx = await b.newContext(dev); const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const ev = []; cdp.on('Tracing.dataCollected', (e) => ev.push(...e.value)); const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
    await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline.stack', transferMode: 'ReportEvents' });
    await p.goto(base + path, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(1500);
    await cdp.send('Tracing.end'); await done;
    const forced = ev.filter((e) => (e.name === 'Layout' || e.name === 'UpdateLayoutTree') && ((e.args?.beginData?.stackTrace || e.args?.data?.stackTrace || []).length));
    const fn = (e) => { const s = e.args?.beginData?.stackTrace || e.args?.data?.stackTrace; return (s[0].functionName || '(anon)') + ':' + s[0].lineNumber + ':' + s[0].columnNumber; };
    console.log(dk.padEnd(8), v.padEnd(6), 'forced', forced.filter((e) => e.name === 'Layout').length, 'layouts', Math.round(forced.filter((e) => e.name === 'Layout').reduce((s, e) => s + (e.dur || 0), 0) / 1000), 'ms;', forced.filter((e) => e.name === 'UpdateLayoutTree').length, 'style recalcs;', [...new Set(forced.map((e) => `${e.name}@${fn(e)}`))].join(', '));
    await ctx.close();
  }
await b.close(); process.exit(0);
