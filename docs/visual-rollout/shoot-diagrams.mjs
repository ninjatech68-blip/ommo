// Diagram squad: screenshots of every kit v2 drawing at 1440 and 390 px, plus reduced motion.
// Usage: node docs/visual-rollout/shoot-diagrams.mjs [base-url]   (default http://127.0.0.1:4191)
import { chromium } from 'playwright-core';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
const BASE = process.argv[2] || 'http://127.0.0.1:4191';
const OUT = path.resolve(import.meta.dirname, 'shots-diagrams');
mkdirSync(OUT, { recursive: true });
const PAGES = [
  ['campaign-operations', '/what-we-do/campaign-operations/'],
  ['marketing-operations', '/what-we-do/marketing-operations/'],
  ['strategy-orchestration', '/what-we-do/omnichannel-strategy-orchestration/'],
  ['activation', '/what-we-do/omnichannel-activation/'],
  ['media', '/what-we-do/media-planning-operations/'],
  ['ai', '/ai/'],
  ['eventops', '/eventops/'],
  ['how-we-work', '/how-we-work/'],
];
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const errors = [];
for (const [mode, w, h, rm] of [['desktop-1440', 1440, 900, false], ['mobile-390', 390, 844, false], ['reduced-1440', 1440, 900, true], ['reduced-390', 390, 844, true]]) {
  if (process.env.MODES && !process.env.MODES.split(',').includes(mode)) continue;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: rm ? 'reduce' : 'no-preference', deviceScaleFactor: 1, bypassCSP: true });
  for (const [name, url] of PAGES) {
    if (only && !only.includes(name)) continue;
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`${mode} ${name}: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`${mode} ${name}: ${e.message}`));
    await page.goto(BASE + url, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: '.hdr, .consent { visibility: hidden !important; }' });
    const figs = await page.$$(name === 'how-we-work' ? 'figure.bp' : 'figure.bp--kit');
    const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    if (sw[0] > sw[1]) errors.push(`${mode} ${name}: horizontal scroll ${sw[0]} > ${sw[1]}`);
    let i = 0;
    for (const f of figs) {
      if (!(await f.isVisible())) { await page.evaluate(() => scrollTo(0, 99999)); continue; }
      await f.scrollIntoViewIfNeeded();
      await page.waitForTimeout(rm ? 200 : 2900);
      await f.screenshot({ path: `${OUT}/${mode}--${name}${figs.length > 1 ? `-${++i}` : ''}.png` });
    }
    if (!figs.length) errors.push(`${mode} ${name}: no figure`);
    await page.close();
  }
  await ctx.close();
}
await browser.close();
console.log(errors.length ? errors.join('\n') : 'ok, no console errors, no horizontal scroll');
