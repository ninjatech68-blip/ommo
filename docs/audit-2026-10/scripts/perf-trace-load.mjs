// Break down main-thread work during page load (what blocks first paint) with a Chrome trace.
// Desktop 4x CPU and mobile 6x CPU, no network throttling (isolates CPU cost). Read-only.
// Usage: node docs/audit-2026-10/scripts/perf-trace-load.mjs
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out'); mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:4173';
const PAGES = ['/', '/what-we-do/', '/how-we-work/', '/case-studies/', '/contact/'];
const NAMES = ['ParseHTML', 'ParseAuthorStyleSheet', 'UpdateLayoutTree', 'Layout', 'PrePaint', 'Paint', 'Layerize', 'Commit', 'EvaluateScript', 'v8.compile', 'FunctionCall', 'RunMicrotasks', 'FireAnimationFrame', 'TimerFire', 'EventDispatch', 'Decode Image', 'HitTest', 'IntersectionObserverController::computeIntersections'];
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const out = [];
for (const [dev, cpu, opt] of [['desktop', 4, { viewport: { width: 1350, height: 940 } }], ['mobile', 6, { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true }]]) {
  for (const p of PAGES) {
    for (let rep = 0; rep < 2; rep++) {
      const ctx = await browser.newContext(opt);
      await ctx.route('**/api/events', (r) => r.fulfill({ status: 204, body: '' }));
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
      const events = [];
      cdp.on('Tracing.dataCollected', (e) => events.push(...e.value));
      const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
      await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,v8.execute,blink,loading', transferMode: 'ReportEvents' });
      await page.goto(BASE + p, { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      const fcp = await page.evaluate(() => (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime);
      await cdp.send('Tracing.end'); await done;
      await ctx.close();
      const tn = events.filter((e) => e.name === 'thread_name' && e.args?.name === 'CrRendererMain');
      // pick the renderer main thread that ran the most work
      const busy = {}; for (const e of events) if (e.ph === 'X' && e.dur && tn.some((t) => t.pid === e.pid && t.tid === e.tid)) busy[`${e.pid}:${e.tid}`] = (busy[`${e.pid}:${e.tid}`] || 0) + e.dur;
      const key = Object.entries(busy).sort((a, b) => b[1] - a[1])[0]?.[0];
      const mt = events.filter((e) => `${e.pid}:${e.tid}` === key && e.ph === 'X' && e.dur);
      const navStart = (events.find((e) => e.name === 'navigationStart' && `${e.pid}:${e.tid}` === key) || mt[0]).ts;
      const fcpTs = navStart + (fcp || 0) * 1000;
      const sum = {};
      for (const e of mt) {
        if (!NAMES.includes(e.name)) continue;
        const pre = e.ts < fcpTs;
        sum[e.name] ||= { preFcpMs: 0, totalMs: 0, max: 0, n: 0 };
        sum[e.name].totalMs += e.dur / 1000; if (pre) sum[e.name].preFcpMs += e.dur / 1000; sum[e.name].max = Math.max(sum[e.name].max, e.dur / 1000); sum[e.name].n++;
      }
      const tasks = mt.filter((e) => e.name === 'RunTask' && e.dur > 50000).map((e) => ({ atMs: Math.round((e.ts - navStart) / 1000), ms: Math.round(e.dur / 1000) }));
      const layouts = mt.filter((e) => e.name === 'Layout').map((e) => ({ atMs: Math.round((e.ts - navStart) / 1000), ms: +(e.dur / 1000).toFixed(1), dirty: e.args?.beginData?.dirtyObjects, total: e.args?.beginData?.totalObjects })).sort((a, b) => b.ms - a.ms).slice(0, 3);
      const styles = mt.filter((e) => e.name === 'UpdateLayoutTree').map((e) => ({ atMs: Math.round((e.ts - navStart) / 1000), ms: +(e.dur / 1000).toFixed(1), el: e.args?.elementCount })).sort((a, b) => b.ms - a.ms).slice(0, 3);
      const scripts = mt.filter((e) => e.name === 'EvaluateScript' || e.name === 'FunctionCall').map((e) => ({ ms: +(e.dur / 1000).toFixed(1), url: (e.args?.data?.url || '').replace(BASE, ''), fn: e.args?.data?.functionName })).sort((a, b) => b.ms - a.ms).slice(0, 4);
      out.push({ dev, cpu, path: p, rep, fcp: Math.round(fcp), longTasks: tasks, topLayouts: layouts, topStyle: styles, topScripts: scripts, sum: Object.fromEntries(Object.entries(sum).filter(([, v]) => v.totalMs > 2).map(([k, v]) => [k, { pre: Math.round(v.preFcpMs), total: Math.round(v.totalMs), max: Math.round(v.max), n: v.n }])) });
      console.log(dev, p, rep, 'FCP', Math.round(fcp), JSON.stringify(out[out.length - 1].sum));
    }
  }
}
await browser.close();
writeFileSync(join(OUT, 'perf-trace-load.json'), JSON.stringify(out, null, 1));
