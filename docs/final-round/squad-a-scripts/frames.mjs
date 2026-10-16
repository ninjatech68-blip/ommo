// Squad A: rAF frame times while wheel-scrolling through a section at 4x CPU, desktop 1440x900.
//   node frames.mjs <base-url> <path> <selector> [rounds=3]
// Scrolls from 300 px above the section to its end, 120 px per wheel step every 40 ms (as the re-audit did).
import { chromium } from 'playwright-core';
import { cpus } from 'node:os';
const cpuSnap = () => cpus().reduce((a, c) => { const t = Object.values(c.times).reduce((x, y) => x + y, 0); a.total += t; a.idle += c.times.idle; return a; }, { total: 0, idle: 0 });
const cpuLoad = (s0) => { const s1 = cpuSnap(); return Math.round(100 * (1 - (s1.idle - s0.idle) / ((s1.total - s0.total) || 1))); };
const [BASE, PATH, SEL, ROUNDS = '3'] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const out = [];
for (let r = 0; r < +ROUNDS; r++) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: false, version: document.body ? '' : '' })); } catch (e) {} });
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  await page.goto(BASE + PATH, { waitUntil: 'load' }); await page.waitForTimeout(1500);
  const box = await page.evaluate((s) => { const e = document.querySelector(s); const r = e.getBoundingClientRect(); return { top: r.top + scrollY, h: e.offsetHeight }; }, SEL);
  await page.evaluate((y) => window.scrollTo(0, y), Math.max(0, box.top - 300)); await page.waitForTimeout(500);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.evaluate(() => { window.__ft = []; let last = performance.now(); const f = (t) => { window.__ft.push(t - last); last = t; if (!window.__stop) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const s0 = cpuSnap();
  for (let y = 0; y < box.h + 300; y += 120) { await page.mouse.wheel(0, 120); await page.waitForTimeout(40); }
  await page.waitForTimeout(300);
  const ft = await page.evaluate(() => { window.__stop = true; return window.__ft.slice(3); });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const s = [...ft].sort((a, b) => a - b);
  out.push({ frames: ft.length, p50: +s[s.length >> 1].toFixed(1), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), over20: ft.filter((x) => x > 20).length, over33: ft.filter((x) => x > 33.4).length, over50: ft.filter((x) => x > 50).length, sectionPx: box.h, cpu: cpuLoad(s0) });
  await ctx.close();
}
const med = (k) => { const a = out.map((x) => x[k]).sort((x, y) => x - y); return a[a.length >> 1]; };
console.log(JSON.stringify({ path: PATH, sel: SEL, p95: med('p95'), p50: med('p50'), over33: med('over33'), over50: med('over50'), frames: med('frames'), sectionPx: med('sectionPx'), runsP95: out.map((x) => x.p95), machineCpu: out.map((x) => x.cpu) }));
await browser.close();
