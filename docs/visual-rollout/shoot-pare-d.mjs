// Pare-back squad D: every kit drawing at 1440 and 390, reduced motion (plus the open list on phones).
// Usage: node docs/visual-rollout/shoot-pare-d.mjs <base-url> <prefix>   e.g. http://127.0.0.1:4196 new | http://127.0.0.1:4173 live
// Filters: ONLY=ai,how-we-work  MODES=reduced-1440,motion-1440
import { chromium } from 'playwright-core';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
const BASE = process.argv[2] || 'http://127.0.0.1:4196';
const PREFIX = process.argv[3] || 'new';
const OUT = path.resolve(import.meta.dirname, 'shots-pare-d');
mkdirSync(OUT, { recursive: true });
const PAGES = [
  ['campaign-operations', '/what-we-do/campaign-operations/'], ['marketing-operations', '/what-we-do/marketing-operations/'],
  ['strategy-orchestration', '/what-we-do/omnichannel-strategy-orchestration/'], ['activation', '/what-we-do/omnichannel-activation/'],
  ['media', '/what-we-do/media-planning-operations/'], ['eventops', '/eventops/'], ['ai', '/ai/'], ['how-we-work', '/how-we-work/'], ['home', '/'],
];
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const notes = [];
const modes = [['reduced-1440', 1440, 900, true], ['reduced-390', 390, 844, true], ['motion-1440', 1440, 900, false]];
for (const [mode, w, h, rm] of modes) {
  if (process.env.MODES ? !process.env.MODES.split(',').includes(mode) : mode.startsWith('motion')) continue;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: rm ? 'reduce' : 'no-preference', deviceScaleFactor: 1, bypassCSP: true });
  for (const [name, url] of PAGES) {
    if (only && !only.includes(name)) continue;
    const page = await ctx.newPage();
    page.on('pageerror', (e) => notes.push(`${mode} ${name}: ${e.message}`));
    try { await page.goto(BASE + url, { waitUntil: 'load', timeout: 20000 }); } catch (e) { notes.push(`${mode} ${name}: ${e.message}`); await page.close(); continue; }
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: '.hdr, .consent, .cookie, [data-consent] { visibility: hidden !important; }' });
    const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    if (sw[0] > sw[1]) notes.push(`${mode} ${name}: horizontal scroll ${sw[0]} > ${sw[1]}`);
    // every figure: kit drawings and any other figure-level chart left on the page
    const figs = []; for (const el of await page.$$('figure.bp, figure.chart-card, .svc-illus figure, [data-xp]:not(:has(figure.bp))')) if (await el.isVisible()) figs.push(el);
    notes.push(`${mode} ${name}: ${figs.length} figure(s)`);
    let i = 0;
    for (const f of figs) {
      const tag = figs.length > 1 ? `-${++i}` : '';
      await f.scrollIntoViewIfNeeded();
      await page.waitForTimeout(rm ? 250 : 1200);
      await f.screenshot({ path: `${OUT}/${PREFIX}--${mode}--${name}${tag}.png` });
      if (w < 1024 && !tag) {
        const b = await f.$('.k-listbtn');
        if (b && await b.isVisible()) { await b.click(); await f.screenshot({ path: `${OUT}/${PREFIX}--${mode}--${name}-list.png` }); await b.click(); }
      }
    }
    await page.close();
  }
  await ctx.close();
}
await browser.close();
console.log(notes.join('\n'));
