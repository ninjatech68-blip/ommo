// Main-thread breakdown while wheel-scrolling a section at 4x CPU (desktop 1350x940), per version.
// Usage: PERF_VERSIONS='{"a":"url","b":"url"}' node scroll-breakdown.mjs <path> <selector>; INJECT_CSS applies to versions named inject*.
import { chromium } from 'playwright-core';
const [path, sel] = process.argv.slice(2);
const V = JSON.parse(process.env.PERF_VERSIONS);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
for (const [v, base] of Object.entries(V)) {
  const ctx = await b.newContext({ viewport: { width: 1350, height: 940 }, bypassCSP: true });
  if (process.env.INJECT_CSS && v.startsWith('inject')) await ctx.addInitScript((c) => document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = c; document.head.appendChild(st); }), process.env.INJECT_CSS);
  await ctx.route('**/api/**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204, body: '' }));
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
  await p.goto(base + path, { waitUntil: 'load' }); await p.waitForTimeout(2500);
  await p.locator('[data-consent-choice]').first().click({ timeout: 1000 }).catch(() => {});
  const g = await p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; }, sel);
  const start = Math.max(0, g.top - 940); await p.evaluate((y) => scrollTo(0, y), start); await p.waitForTimeout(800);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await p.mouse.move(675, 470);
  const ev = []; cdp.on('Tracing.dataCollected', (e) => ev.push(...e.value)); const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' });
  for (let y = 0; y < g.h + 940; y += 100) { await p.mouse.wheel(0, 100); await p.waitForTimeout(16); }
  await p.waitForTimeout(600); await cdp.send('Tracing.end'); await done;
  const agg = {}; for (const e of ev) if (e.ph === 'X' && e.dur > 0) { agg[e.name] ||= 0; agg[e.name] += e.dur / 1000; }
  const top = Object.entries(agg).filter(([k]) => !/ThreadControllerImpl|RunTask|ProxyMain|Scheduler|TaskQueue/.test(k)).sort((a, c) => c[1] - a[1]).slice(0, 14).map(([k, ms]) => `${k} ${Math.round(ms)}`);
  const longT = ev.filter((e) => e.name === 'RunTask' && e.dur > 50000).map((e) => Math.round(e.dur / 1000));
  console.log(v, 'long tasks', longT.join(','), '\n  ', top.join(' | '));
  await ctx.close();
}
await b.close(); process.exit(0);
