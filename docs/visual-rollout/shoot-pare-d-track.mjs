// Pare-back squad D: How we work scroll-driven assembly frames at 1440 (motion allowed).
// Usage: node docs/visual-rollout/shoot-pare-d-track.mjs <base-url>
import { chromium } from 'playwright-core';
import path from 'node:path';
const BASE = process.argv[2] || 'http://127.0.0.1:4196';
const OUT = path.resolve(import.meta.dirname, 'shots-pare-d');
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference', bypassCSP: true });
const page = await ctx.newPage();
await page.goto(BASE + '/how-we-work/', { waitUntil: 'load' });
await page.addStyleTag({ content: '.consent, .cookie { visibility: hidden !important; }' });
const box = await page.$eval('.hw-pin', (el) => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, h: el.offsetHeight }; });
for (const p of [0.3, 0.6, 1]) {
  await page.evaluate(([t, hh, q]) => scrollTo(0, t + (hh - innerHeight) * q), [box.top, box.h, p]);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/new--motion-1440--how-we-work-track${Math.round(p * 100)}.png` });
}
await browser.close();
console.log('ok');
