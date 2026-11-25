// Before/after shots for the font + numbering + light menu round.
// Usage: node docs/visual-rollout/scripts/shoot-fontnum.mjs <base> <prefix>   e.g. http://127.0.0.1:4190 before
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const BASE = process.argv[2] || 'http://127.0.0.1:4188';
const PRE = process.argv[3] || 'after';
const OUT = 'docs/visual-rollout/shots-fontnum';
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ v: 1, analytics: 'denied', ts: Date.now() })); } catch (e) {} });
const hideConsent = (p) => p.evaluate(() => { const e = document.querySelector('[data-consent]'); if (e) e.style.setProperty('display', 'none', 'important'); });
const pages = [['home', '/'], ['service', '/what-we-do/campaign-operations/'], ['wwd', '/what-we-do/'], ['hww', '/how-we-work/'], ['case', '/case-studies/launch-ready-marketing-operations/'], ['ai', '/ai/'], ['industry', '/who-we-serve/pharmaceuticals/']];
for (const [name, path] of pages) {
  const p = await ctx.newPage();
  await p.goto(BASE + path, { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => document.fonts.ready); await hideConsent(p);
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${OUT}/${PRE}-${name}-1440.png`, fullPage: name !== 'home' && name !== 'wwd' });
  if (name === 'home' || name === 'wwd') {
    // the offer panels and the rest of the page in viewport-sized steps
    const h = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 900, i = 2; y < Math.min(h, 900 * 7); y += 900, i++) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(350); await p.screenshot({ path: `${OUT}/${PRE}-${name}-1440-${i}.png` }); }
  }
  await p.close();
}
const p = await ctx.newPage();
await p.goto(BASE + '/', { waitUntil: 'domcontentloaded' }); await hideConsent(p);
await p.evaluate(() => document.fonts.ready);
for (const id of ['services', 'industries']) {
  await p.click(`[aria-controls="mega-${id}"]`); await p.waitForTimeout(400);
  await p.screenshot({ path: `${OUT}/${PRE}-mega-${id}-1440.png`, clip: { x: 0, y: 0, width: 1440, height: 760 } });
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
}
await ctx.close();
const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const mp = await m.newPage();
await mp.goto(BASE + '/', { waitUntil: 'domcontentloaded' }); await hideConsent(mp);
await mp.click('.menu-btn'); await mp.waitForTimeout(500);
await mp.screenshot({ path: `${OUT}/${PRE}-drawer-390.png` });
await mp.click('#drawer summary:has-text("What we do")'); await mp.waitForTimeout(300);
await mp.screenshot({ path: `${OUT}/${PRE}-drawer-wwd-390.png` });
await b.close();
console.log('shots', PRE);
