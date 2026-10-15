// Re-audit (15 Oct 2026): mobile drawer open AND close cost (Event Timing breakdown), 412x823 DPR 1.75, 6x CPU,
// page loaded unthrottled on the network (interaction cost only). 5 cycles per page and per close method.
// The lab matrix (perf-lab.mjs) showed the session-worst interaction on mobile was the Esc keydown that closes the drawer.
// Usage: node docs/reaudit-2026-10/scripts/perf-drawer-close.mjs
import { chromium } from 'playwright-core';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cpus } from 'node:os';
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out'); mkdirSync(OUT, { recursive: true });
const FILE = join(OUT, 'drawer-close.jsonl');
const BASE = process.env.BASE || 'http://127.0.0.1:4761';
const PAGES = ['/', '/case-studies/', '/how-we-work/', '/contact/'];
const cpuSnap = () => cpus().reduce((a, c) => { const t = Object.values(c.times).reduce((x, y) => x + y, 0); a.total += t; a.idle += c.times.idle; return a; }, { total: 0, idle: 0 });
const INIT = () => { const E = window.__ev = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.interactionId) E.push({ n: e.name, id: e.interactionId, d: e.duration, inD: e.processingStart - e.startTime, proc: e.processingEnd - e.processingStart, pres: e.startTime + e.duration - e.processingEnd }); })).observe({ type: 'event', buffered: true, durationThreshold: 16 }); };
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const path of PAGES) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });
  await ctx.route('**/api/**', (r) => r.fulfill({ status: 204, body: '' }));
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  await page.goto(BASE + path, { waitUntil: 'load' }); await page.waitForTimeout(1500);
  const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  const worst = async (fn) => { const b = await page.evaluate(() => window.__ev.length); await fn(); await page.waitForTimeout(800); const ev = await page.evaluate((x) => window.__ev.slice(x), b); const w = ev.sort((p, q) => q.d - p.d)[0]; return w ? { d: Math.round(w.d), ev: w.n, inD: Math.round(w.inD), proc: Math.round(w.proc), pres: Math.round(w.pres) } : { d: 0 }; };
  const c0 = cpuSnap();
  for (let i = 0; i < 5; i++) {
    const open = await worst(() => page.tap('[data-dialog-open="drawer"]'));
    const method = i % 2 ? 'button' : 'esc';
    const close = await worst(() => (method === 'esc' ? page.keyboard.press('Escape') : page.tap('#drawer [data-dialog-close]')));
    const c1 = cpuSnap();
    const rec = { path, i, open, close, method, machineCpu: Math.round(100 * (1 - (c1.idle - c0.idle) / (c1.total - c0.total))) };
    appendFileSync(FILE, JSON.stringify(rec) + '\n'); console.log(JSON.stringify(rec));
  }
  await ctx.close();
}
await browser.close();
