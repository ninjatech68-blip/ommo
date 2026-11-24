// How we work declutter: full-page and drawing shots at 1440 and 390 (reduced motion), plus motion frames at 1440.
// Usage: node docs/visual-rollout/shoot-hww.mjs <base-url> <prefix>   e.g. http://127.0.0.1:4190 before | http://127.0.0.1:4198 after
import { chromium } from 'playwright-core';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
const BASE = process.argv[2] || 'http://127.0.0.1:4198';
const PREFIX = process.argv[3] || 'after';
const OUT = path.resolve(import.meta.dirname, 'shots-hww');
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const notes = [];
const modes = (process.env.MODES || 'reduced-1440,reduced-390,motion-1440,motion-390').split(',');
const DEF = { 'reduced-1440': [1440, 900, true], 'reduced-390': [390, 844, true], 'motion-1440': [1440, 900, false], 'motion-390': [390, 844, false] };
for (const mode of modes) {
  const [w, h, rm] = DEF[mode];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: rm ? 'reduce' : 'no-preference', deviceScaleFactor: 1, bypassCSP: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: 99, at: 'shot' })); } catch {} });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => notes.push(`${mode}: ${e.message}`));
  await page.goto(BASE + '/how-we-work/', { waitUntil: 'load', timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: '[data-consent] { visibility: hidden !important; }' });
  const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth, document.documentElement.scrollHeight]);
  notes.push(`${mode}: page height ${sw[2]}${sw[0] > sw[1] ? ` HORIZONTAL SCROLL ${sw[0]}` : ''}`);
  if (rm) {
    // walk the page so lazy draw-on finishes, then a full-page shot
    for (let y = 0; y < sw[2]; y += h / 2) { await page.evaluate((yy) => scrollTo(0, yy), y); await page.waitForTimeout(80); }
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/${PREFIX}--${mode}--full.png`, fullPage: true });
    const fig = await page.$('#workflow figure');
    if (fig) {
      await fig.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
      await fig.screenshot({ path: `${OUT}/${PREFIX}--${mode}--figure.png` });
      const b = await fig.$('.k-listbtn');
      if (w < 1024 && b && await b.isVisible()) { await b.click(); await page.waitForTimeout(200); await fig.screenshot({ path: `${OUT}/${PREFIX}--${mode}--figure-list.png` }); await b.click(); }
    }
  } else {
    // motion: frames across the pinned track
    const top = await page.evaluate(() => { const p = document.querySelector('.hw-pin') || document.querySelector('#workflow'); return p.getBoundingClientRect().top + scrollY; });
    const len = await page.evaluate(() => (document.querySelector('.hw-pin') || document.querySelector('#workflow')).offsetHeight);
    for (const f of [0, 0.25, 0.5, 0.8]) {
      await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.round(top - 80 + f * len));
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${OUT}/${PREFIX}--${mode}--track-${Math.round(f * 100)}.png` });
    }
  }
  await ctx.close();
}
await browser.close();
console.log(notes.join('\n'));
