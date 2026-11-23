// Review-only: screenshots of the style frame (served on :4185) at 1440 and 390, plus a reduced-motion still.
import { chromium } from 'playwright-core';
import path from 'node:path';
const BASE = process.env.SF_URL || 'http://127.0.0.1:4185/';
const OUT = path.resolve(import.meta.dirname, '../style-frame/shots');
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const errors = [];
async function shoot(name, w, h, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: opts.rm ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('requestfailed', (r) => errors.push(`${name}: failed ${r.url()}`));
  await page.goto(BASE, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  // scroll through so draw-on plays
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += h / 2) { await page.evaluate((yy) => scrollTo(0, yy), y); await page.waitForTimeout(120); }
  await page.waitForTimeout(3200);
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(opts.heroWait || 2600);
  const sw = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  console.log(name, 'scrollWidth', sw.sw, 'clientWidth', sw.cw, sw.sw > sw.cw ? 'H-SCROLL!' : 'ok');
  await page.screenshot({ path: `${OUT}/${name}--fold.png` });
  await page.screenshot({ path: `${OUT}/${name}--full.png`, fullPage: true });
  if (opts.sections) for (const id of opts.sections) { const el = await page.$(id); if (el) await el.screenshot({ path: `${OUT}/${name}--${id.slice(1)}.png` }); }
  await ctx.close();
}
const SECS = ['#hero', '#tints', '#colour', '#kit', '#redraw', '#proof', '#data', '#icons', '#craft'];
await shoot('desktop-1440', 1440, 900, { sections: SECS });
await shoot('mobile-390', 390, 844, { sections: SECS });
await shoot('reduced-motion-1440', 1440, 900, { rm: true });
await shoot('reduced-motion-390', 390, 844, { rm: true });
await browser.close();
console.log(errors.length ? errors.join('\n') : 'no console errors');
