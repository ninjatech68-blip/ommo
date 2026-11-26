// Scroll frame rate on key sections, BEFORE (:4173) vs AFTER (:4190).
// Desktop 1350x940; CPU 1x (unthrottled) and 4x. Wheel-scrolls through the section in 100 px steps every 16 ms
// (about 6,000 px/s, a brisk trackpad flick) and records rAF intervals plus main-thread long tasks.
// Usage: node docs/perf-review-2026-11/scripts/scroll.mjs [runs=3]  -> out/scroll-raw.jsonl
// After-fixes re-run (27 Nov 2026): env PERF_VERSIONS='{"fixed":"http://127.0.0.1:4186"}' replaces the version map and PERF_TAG=x writes *-x.jsonl.
import { chromium } from 'playwright-core';
import { mkdirSync, appendFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cpus } from 'node:os';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'out'); mkdirSync(OUT, { recursive: true });
const RUNS = Number(process.argv[2] || 3);
const VERSIONS = process.env.PERF_VERSIONS ? JSON.parse(process.env.PERF_VERSIONS) : { before: 'http://127.0.0.1:4173', after: 'http://127.0.0.1:4190' };
const ONLYT = process.env.PERF_TARGETS ? process.env.PERF_TARGETS.split(',') : null;
const CPUS = process.env.PERF_CPUS ? process.env.PERF_CPUS.split(',').map(Number) : [1, 4];
const TARGETS = [
  { key: 'home-panels', path: '/', sel: '[data-offer-track]' },
  { key: 'hww-assembly', path: '/how-we-work/', sel: '#assembly' },
  { key: 'service-diagram', path: '/what-we-do/campaign-operations/', sel: 'figure.bp' },
  { key: 'home-full', path: '/', sel: 'body' },
];
const cpuSnap = () => cpus().reduce((a, c) => { const t = Object.values(c.times).reduce((x, y) => x + y, 0); a.total += t; a.idle += c.times.idle; return a; }, { total: 0, idle: 0 });
const cpuLoad = (s0) => { const s1 = cpuSnap(); return Math.round(100 * (1 - (s1.idle - s0.idle) / ((s1.total - s0.total) || 1))); };

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
for (let run = 0; run < RUNS; run++) for (const cpu of CPUS) for (const t of TARGETS.filter((x) => !ONLYT || ONLYT.includes(x.key))) for (const v of (run % 2 ? Object.keys(VERSIONS).reverse() : Object.keys(VERSIONS))) {
  const ctx = await browser.newContext({ viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1 });
  await ctx.route('**/api/**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204, body: '' }));
  await ctx.addInitScript(() => { window.__lt = []; try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(e.duration))).observe({ type: 'longtask' }); } catch (e) {} });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await page.goto(VERSIONS[v] + t.path, { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  // dismiss consent bar if present, so it does not overlay
  await page.locator('[data-consent-choice]').first().click({ timeout: 1000 }).catch(() => {});
  const geo = await page.evaluate((sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height, H: document.documentElement.scrollHeight }; }, t.sel);
  if (!geo) { console.log(`${v} ${t.key}: selector missing`); await ctx.close(); continue; }
  const start = t.key === 'home-full' ? 0 : Math.max(0, geo.top - 940);
  const dist = t.key === 'home-full' ? geo.H - 940 : Math.min(geo.h + 940, geo.H - start - 940);
  await page.evaluate((y) => window.scrollTo(0, y), start);
  await page.waitForTimeout(800);
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await page.mouse.move(675, 470);
  await page.evaluate(() => { window.__lt = []; window.__gaps = []; let last = performance.now(); window.__run = true; const loop = (ts) => { window.__gaps.push(ts - last); last = ts; if (window.__run) requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
  const c0 = cpuSnap(); const t0 = Date.now();
  for (let y = 0; y < dist; y += 100) { await page.mouse.wheel(0, 100); await page.waitForTimeout(16); }
  await page.waitForTimeout(600);
  const res = await page.evaluate(() => { window.__run = false; const g = window.__gaps.slice(2); const s = [...g].sort((a, b) => a - b); const sum = g.reduce((a, b) => a + b, 0);
    return { frames: g.length, fps: +(1000 * g.length / sum).toFixed(1), p50: +s[Math.floor(s.length * 0.5)].toFixed(1), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), over33: g.filter((x) => x > 33.4).length, over50: g.filter((x) => x > 50).length, longtasks: window.__lt.length, ltMs: Math.round(window.__lt.reduce((a, b) => a + b, 0)) }; });
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const r = { run, cpu, target: t.key, version: v, dist: Math.round(dist), wallMs: Date.now() - t0, machineCpu: cpuLoad(c0), ...res };
  appendFileSync(join(OUT, `scroll-raw${process.env.PERF_TAG ? '-' + process.env.PERF_TAG : ''}.jsonl`), JSON.stringify(r) + '\n');
  console.log(JSON.stringify(r));
  await ctx.close();
}
await browser.close();
