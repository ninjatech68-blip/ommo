// Home whole-page wheel scroll at 4x CPU (as scroll.mjs home-full), traced: per version, the long tasks (>50 ms)
// with what fills them (top child events, JS function/url), and totals. Usage: PERF_VERSIONS='{...}' node home-full-trace.mjs [runs=2]
import { chromium } from 'playwright-core';
const V = JSON.parse(process.env.PERF_VERSIONS); const RUNS = Number(process.argv[2] || 2);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
for (let run = 0; run < RUNS; run++) for (const [v, base] of (run % 2 ? Object.entries(V).reverse() : Object.entries(V))) {
  const ctx = await b.newContext({ viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1 });
  await ctx.route('**/api/**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204, body: '' }));
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
  await p.goto(base + '/', { waitUntil: 'load' }); await p.waitForTimeout(2500);
  await p.locator('[data-consent-choice]').first().click({ timeout: 1000 }).catch(() => {});
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(800);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await p.mouse.move(675, 470);
  const ev = []; cdp.on('Tracing.dataCollected', (e) => ev.push(...e.value)); const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink.animations', transferMode: 'ReportEvents' });
  await p.evaluate(() => { window.__g = []; let l = performance.now(); window.__r = true; const f = (t) => { window.__g.push(t - l); l = t; if (window.__r) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  for (let y = 0; y < H - 940; y += 100) { await p.mouse.wheel(0, 100); await p.waitForTimeout(16); }
  await p.waitForTimeout(600);
  const fps = await p.evaluate(() => { window.__r = false; const g = window.__g.slice(2); return +(1000 * g.length / g.reduce((a, c) => a + c, 0)).toFixed(1); });
  await cdp.send('Tracing.end'); await done;
  const main = ev.filter((e) => e.ph === 'X' && e.dur);
  // main renderer thread = the thread with the most RunTask time that also has FireAnimationFrame
  const tid = Object.entries(main.filter((e) => e.name === 'FireAnimationFrame').reduce((a, e) => (a[e.tid] = (a[e.tid] || 0) + 1, a), {})).sort((a, c) => c[1] - a[1])[0]?.[0];
  const mt = main.filter((e) => String(e.tid) === tid);
  const tot = {}; for (const e of mt) tot[e.name] = (tot[e.name] || 0) + e.dur / 1000;
  const longs = mt.filter((e) => e.name === 'RunTask' && e.dur > 50000);
  const fill = {};
  for (const L of longs) for (const e of mt) if (e !== L && e.ts >= L.ts && e.ts + e.dur <= L.ts + L.dur && !/RunTask|ThreadController|Scheduler/.test(e.name)) {
    const k = e.name === 'FunctionCall' ? `FunctionCall ${e.args?.data?.functionName || ''}@${(e.args?.data?.url || '').split('/').pop()}:${e.args?.data?.lineNumber}` : e.name === 'TimerFire' || e.name === 'EventDispatch' ? `${e.name} ${e.args?.data?.type || ''}` : e.name;
    fill[k] = (fill[k] || 0) + e.dur / 1000;
  }
  const anims = ev.filter((e) => e.name === 'Animation' && e.ph === 'b').map((e) => `${e.args?.data?.displayName}@${(e.args?.data?.nodeName || '').slice(0, 40)}`);
  const cf = ev.filter((e) => e.name === 'Animation' && e.args?.data?.compositeFailed).map((e) => e.args.data.unsupportedProperties || e.args.data.compositeFailed);
  console.log(`\n${v} run${run} fps ${fps} long tasks ${longs.length} = ${Math.round(longs.reduce((s, e) => s + e.dur / 1000, 0))} ms`);
  console.log('  totals:', ['Paint', 'UpdateLayoutTree', 'Layout', 'PrePaint', 'Layerize', 'Commit', 'FunctionCall', 'HitTest', 'IntersectionObserverController::computeIntersections'].map((k) => `${k.replace('IntersectionObserverController::computeIntersections', 'IO')} ${Math.round(tot[k] || 0)}`).join(' | '));
  console.log('  inside long tasks:', Object.entries(fill).sort((a, c) => c[1] - a[1]).slice(0, 10).map(([k, ms]) => `${k} ${Math.round(ms)}`).join(' | '));
  console.log('  animations:', [...new Set(anims)].join(', '), '| compositeFailed:', JSON.stringify(cf.slice(0, 4)));
  await ctx.close();
}
await b.close(); process.exit(0);
