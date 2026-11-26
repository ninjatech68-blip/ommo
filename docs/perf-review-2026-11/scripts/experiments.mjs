// What-if experiments on AFTER (:4190) only, by injecting CSS into the page under test (no site code changed).
// 1. Service-diagram scroll at 4x CPU: baseline vs proposed draw-on tweaks.
// 2. Load main-thread (mobile, 4x CPU) with content-visibility on below-the-fold bands.
// Usage: node experiments.mjs [runs=3] -> out/experiments-raw.jsonl
import { chromium } from 'playwright-core';
import { appendFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cpus } from 'node:os';
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
const RUNS = Number(process.argv[2] || 3);
const BASE = 'http://127.0.0.1:4190';
const snap = () => cpus().reduce((a, c) => { const t = Object.values(c.times).reduce((x, y) => x + y, 0); a.t += t; a.i += c.times.idle; return a; }, { t: 0, i: 0 });
const load = (s0) => { const s1 = snap(); return Math.round(100 * (1 - (s1.i - s0.i) / (s1.t - s0.t))); };
const SCROLL_VARIANTS = {
  baseline: '',
  'layer-frame': '.k-frame{will-change:transform}',
  'short-stagger': '.k-armed.is-in .k-in{transition-duration:.3s!important;transition-delay:0s!important}.k-armed.is-in .k-draw{transition-duration:.6s!important}',
  'layer+short': '.k-frame{will-change:transform}.k-armed.is-in .k-in{transition-duration:.3s!important;transition-delay:0s!important}.k-armed.is-in .k-draw{transition-duration:.6s!important}',
  'svg-fade+strokes': '.k-armed .k-in{opacity:1!important;transition:none!important}.k-armed .k-svg{opacity:0;will-change:opacity}.k-armed.is-in .k-svg{opacity:1;transition:opacity .6s ease-out}',
  'no-drawon': '.k-armed .k-in{opacity:1!important;transition:none!important}.k-armed .k-draw{stroke-dashoffset:0!important;transition:none!important}',
};
const CV = '.band ~ .band, .band ~ .cta-band{content-visibility:auto;contain-intrinsic-size:auto 900px}';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const ctxOpts = { viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1, bypassCSP: true }; // site CSP blocks injected <style> otherwise
for (let run = 0; run < RUNS; run++) {
  for (const [name, css] of Object.entries(SCROLL_VARIANTS)) for (const path of ['/what-we-do/campaign-operations/', '/']) {
    const ctx = await b.newContext(ctxOpts);
    await ctx.route('**/api/**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204, body: '' }));
    if (css) await ctx.addInitScript((c) => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = c; document.head.appendChild(s); }); }, css);
    const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
    await page.goto(BASE + path, { waitUntil: 'load' }); await page.waitForTimeout(2000);
    await page.locator('[data-consent-choice]').first().click({ timeout: 1000 }).catch(() => {});
    const g = await page.evaluate(() => { const el = document.querySelector('figure.bp'); const r = el.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; });
    await page.evaluate((y) => scrollTo(0, y), Math.max(0, g.top - 940)); await page.waitForTimeout(600);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await page.mouse.move(675, 470);
    await page.evaluate(() => { window.__gaps = []; let last = performance.now(); window.__run = true; const loop = (t) => { window.__gaps.push(t - last); last = t; if (window.__run) requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
    const s0 = snap();
    for (let y = 0; y < g.h + 940; y += 100) { await page.mouse.wheel(0, 100); await page.waitForTimeout(16); }
    await page.waitForTimeout(1500); // let the draw-on finish
    const r = await page.evaluate(() => { window.__run = false; const x = window.__gaps.slice(2); const s = [...x].sort((a, b) => a - b); return { fps: +(1000 * x.length / x.reduce((a, b) => a + b, 0)).toFixed(1), p95: +s[Math.floor(s.length * .95)].toFixed(1), over33: x.filter((v) => v > 33.4).length }; });
    appendFileSync(join(OUT, 'experiments-raw.jsonl'), JSON.stringify({ exp: 'scroll', run, variant: name, path, machineCpu: load(s0), ...r }) + '\n');
    await ctx.close();
  }
  for (const [name, css] of Object.entries({ baseline: '', 'content-visibility': CV })) for (const path of ['/', '/what-we-do/campaign-operations/', '/how-we-work/', '/case-studies/']) {
    const ctx = await b.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true, bypassCSP: true });
    await ctx.route('**/api/**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204, body: '' }));
    // inject before first style resolution: parser-inserted at document start
    if (css) await ctx.addInitScript((c) => { const s = document.createElement('style'); s.textContent = c; (document.head || document.documentElement).appendChild(s); }, css);
    const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await cdp.send('Performance.enable');
    const s0 = snap();
    await page.goto(BASE + path, { waitUntil: 'load' }); await page.waitForTimeout(2000);
    const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    const fcp = await page.evaluate(() => (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime);
    appendFileSync(join(OUT, 'experiments-raw.jsonl'), JSON.stringify({ exp: 'load', run, variant: name, path, machineCpu: load(s0), fcp: Math.round(fcp), layoutMs: Math.round(m.LayoutDuration * 1000), styleMs: Math.round(m.RecalcStyleDuration * 1000), taskMs: Math.round(m.TaskDuration * 1000) }) + '\n');
    await ctx.close();
  }
}
await b.close();
