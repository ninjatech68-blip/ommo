// Review-only: screenshots of the static mockup (../index.html over file://) at 1440 and 390.
// One shot per option and page (shots/<opt>-<page>-<w>.png) plus one per option (shots/<opt>-all-<w>.png).
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const URL = pathToFileURL(path.resolve(import.meta.dirname, '../index.html')).href;
const OUT = path.resolve(import.meta.dirname, '../shots');
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const errors = [];
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${w}: ${m.text()}`); });
  page.on('requestfailed', (r) => errors.push(`${w}: failed ${r.url()}`));
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  console.log(w, 'scrollWidth', sw[0], 'clientWidth', sw[1], sw[0] > sw[1] ? 'H-SCROLL!' : 'ok');
  for (const f of await page.$$('[data-shot]')) {
    const id = await f.getAttribute('data-shot');
    const site = await f.$('.site');
    const hh = await f.evaluate((el) => Math.round(el.querySelector('.site > section').getBoundingClientRect().height));
    console.log(`  ${id}-${w}: hero ${hh}px`);
    await site.screenshot({ path: `${OUT}/${id}-${w}.png` });
  }
  for (const o of ['A', 'B', 'C', 'D']) await (await page.$(`#opt-${o}`)).screenshot({ path: `${OUT}/${o}-all-${w}.png` });
  await ctx.close();
}
await browser.close();
console.log(errors.length ? errors.join('\n') : 'no console errors, no failed requests');
