// Home Variation 1 ("Refined current"): full-page shots at 1440 and 390, with and without reduced motion,
// plus the three rebuilt sections at each width. Checks horizontal scroll and page errors.
// Usage: node docs/visual-rollout/shoot-home-v1.mjs [base-url]   e.g. http://127.0.0.1:4187
import { chromium } from 'playwright-core';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
const BASE = process.argv[2] || 'http://127.0.0.1:4187';
const OUT = path.resolve(import.meta.dirname, 'shots-home-v1');
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const notes = [];
const DEF = { 'motion-1440': [1440, 900, false], 'motion-390': [390, 844, false], 'reduced-1440': [1440, 900, true], 'reduced-390': [390, 844, true] };
for (const [mode, [w, h, rm]] of Object.entries(DEF)) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: rm ? 'reduce' : 'no-preference', deviceScaleFactor: 1, bypassCSP: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: 99, at: 'shot' })); } catch {} });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => notes.push(`${mode}: pageerror ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') notes.push(`${mode}: console ${m.text()}`); });
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 30000 }); await page.waitForTimeout(1500);
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: '[data-consent] { visibility: hidden !important; }' });
  const sh = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < sh; y += h / 2) { await page.evaluate((yy) => scrollTo(0, yy), y); await page.waitForTimeout(rm ? 60 : 160); }
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(400);
  const m = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth, document.documentElement.scrollHeight]);
  notes.push(`${mode}: page height ${m[2]}${m[0] > m[1] ? ` HORIZONTAL SCROLL ${m[0]}` : ''}`);
  await page.screenshot({ path: `${OUT}/home-${mode}--full.png`, fullPage: true });
  if (rm) {
    for (const [id, name] of [['shift-h', 'shifts'], ['diff-h', 'why'], ['run-h', 'run']]) {
      const sec = await page.$(`section[aria-labelledby="${id}"]`);
      if (sec) { await sec.scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await sec.screenshot({ path: `${OUT}/home-${mode}--${name}.png` }); }
    }
  }
  await ctx.close();
}
await browser.close();
console.log(notes.join('\n'));
