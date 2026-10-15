// Re-audit (15 Oct 2026): quantify the /how-we-work/ desktop TBT owed to the pinned ScrollTrigger.
// Variants, interleaved per round (A B C D, then rotated), desktop 1350x940, 4x CPU, Fast 4G, cold cache:
//   A  shipped           explode.js as built (pin: true)
//   B  no-pin            explode.js served with `pin: true, anticipatePin: 1` -> `pin: false` (same timeline + ScrollTrigger, no pin spacer / pin refresh-all)
//   C  no-ScrollTrigger  explode.js served with the scrollTrigger block removed (timeline built, never measured); proxy for a CSS scroll-driven animation
//   D  no-motion         GSAP, ScrollTrigger and explode.js aborted (floor: the static finished drawing, as phones get it)
// Only the response body seen by this browser is rewritten (Playwright route); nothing on disk or on the server changes.
// Usage: node docs/reaudit-2026-10/scripts/perf-hww-pin-ab.mjs [rounds=5]
import { chromium } from 'playwright-core';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cpus } from 'node:os';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out'); mkdirSync(OUT, { recursive: true });
const FILE = join(OUT, 'hww-pin-ab.jsonl');
const BASE = process.env.BASE || 'http://127.0.0.1:4761';
const ROUNDS = Number(process.argv[2] || 5);
const NET = { latency: 165, downloadThroughput: 9000 * 1024 / 8, uploadThroughput: 1500 * 1024 / 8 };
const cpuSnap = () => cpus().reduce((a, c) => { const t = Object.values(c.times).reduce((x, y) => x + y, 0); a.total += t; a.idle += c.times.idle; return a; }, { total: 0, idle: 0 });

const INIT = () => {
  const P = window.__perf = { lt: [], paints: [], lcp: [] };
  new PerformanceObserver((l) => l.getEntries().forEach((e) => P.lt.push({ t: e.startTime, d: e.duration }))).observe({ type: 'longtask', buffered: true });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => P.paints.push({ n: e.name, t: e.startTime }))).observe({ type: 'paint', buffered: true });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => P.lcp.push(e.startTime))).observe({ type: 'largest-contentful-paint', buffered: true });
};

async function run(browser, variant) {
  const ctx = await browser.newContext({ viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/api/**', (r) => r.fulfill({ status: 204, body: '' }));
  if (variant === 'D') await ctx.route(/\/assets\/(gsap|ScrollTrigger|explode)\.[0-9a-f]{10}\.js/, (r) => r.abort());
  if (variant === 'B' || variant === 'C') {
    await ctx.route(/\/assets\/explode\.[0-9a-f]{10}\.js/, async (r) => {
      const res = await r.fetch(); let body = await res.text();
      const before = body;
      if (variant === 'B') body = body.replace(/pin:\s*(!0|true)\s*,\s*anticipatePin:\s*1\s*,?/, 'pin:false,');
      else body = body.replace(/scrollTrigger:\s*\{[\s\S]*?onUpdate:[^}]*\}\s*,?\s*\}\s*,?/, '');
      if (body === before) throw new Error('rewrite did not apply for ' + variant);
      await r.fulfill({ status: 200, contentType: 'application/javascript', body });
    });
  }
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, ...NET });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Performance.enable');
  const c0 = cpuSnap();
  await page.goto(BASE + '/how-we-work/', { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(5000);
  const c1 = cpuSnap();
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const p = await page.evaluate(() => ({ ...window.__perf, animated: !!document.querySelector('[data-xp].is-animated'), st: window.ScrollTrigger ? window.ScrollTrigger.getAll().length : 0, spacer: !!document.querySelector('.pin-spacer') }));
  // Scroll pass through the section: frame gaps (rAF) while scrolling, to show what the variant does to jank.
  const sc = await page.evaluate(async () => {
    const el = document.querySelector('[data-xp]'); const top = el.getBoundingClientRect().top + scrollY - 200; const H = el.offsetHeight + innerHeight * 2.4;
    const gaps = []; let last = performance.now(), go = true; const loop = (t) => { gaps.push(t - last); last = t; if (go) requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    for (let y = top; y <= top + H; y += 80) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 50)); }
    await new Promise((r) => setTimeout(r, 600)); go = false;
    gaps.sort((a, b) => a - b); return { frames: gaps.length, over50: gaps.filter((g) => g > 50).length, p95: Math.round(gaps[Math.floor(gaps.length * 0.95)] * 10) / 10 };
  });
  const ltAfterScroll = await page.evaluate((n) => window.__perf.lt.slice(n), p.lt.length);
  await ctx.close();
  const fcp = (p.paints.find((x) => x.n === 'first-contentful-paint') || {}).t ?? null;
  const blk = (xs) => Math.round(xs.reduce((s, l) => s + Math.max(0, l.d - 50), 0));
  return {
    variant, machineCpu: Math.round(100 * (1 - (c1.idle - c0.idle) / (c1.total - c0.total))), fcp: Math.round(fcp), lcp: Math.round(p.lcp[p.lcp.length - 1] || 0),
    tbt: blk(p.lt.filter((l) => l.t >= fcp)), blockingAll: blk(p.lt), longtasks: p.lt.length, longest: Math.round(Math.max(0, ...p.lt.map((l) => l.d))),
    layoutCount: m.LayoutCount, recalcStyleCount: m.RecalcStyleCount, layoutMs: Math.round(m.LayoutDuration * 1000), styleMs: Math.round(m.RecalcStyleDuration * 1000), scriptMs: Math.round(m.ScriptDuration * 1000), taskMs: Math.round(m.TaskDuration * 1000),
    animated: p.animated, triggers: p.st, pinSpacer: p.spacer, scroll: sc, scrollBlocking: blk(ltAfterScroll), scrollLongest: Math.round(Math.max(0, ...ltAfterScroll.map((l) => l.d))),
  };
}

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--disable-extensions'] });
const V = ['A', 'B', 'C', 'D'];
for (let r = 0; r < ROUNDS; r++) {
  const order = V.map((_, i) => V[(i + r) % V.length]);
  for (const v of order) {
    try { const res = await run(browser, v); res.round = r; appendFileSync(FILE, JSON.stringify(res) + '\n'); console.log(r, v, JSON.stringify(res)); }
    catch (e) { console.log('error', r, v, String(e.message).slice(0, 160)); }
  }
}
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
