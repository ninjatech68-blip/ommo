// Fix squad A: figure screenshots at 1440 and 390, motion and reduced motion.
// Usage: node docs/visual-rollout/shoot-fix-a.mjs [base-url]   (default http://127.0.0.1:4195). Filters: ONLY=ai,how-we-work  MODES=reduced-1440
import { chromium } from 'playwright-core';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
const BASE = process.argv[2] || 'http://127.0.0.1:4195';
const OUT = path.resolve(import.meta.dirname, 'shots-fix-a');
mkdirSync(OUT, { recursive: true });
const PAGES = [
  ['how-we-work', '/how-we-work/'], ['ai', '/ai/'], ['marketing-operations', '/what-we-do/marketing-operations/'], ['campaign-operations', '/what-we-do/campaign-operations/'],
  ['strategy-orchestration', '/what-we-do/omnichannel-strategy-orchestration/'], ['activation', '/what-we-do/omnichannel-activation/'], ['media', '/what-we-do/media-planning-operations/'], ['eventops', '/eventops/'],
  ['home-run', '/'],
];
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const errors = [];
const modes = [['desktop-1440', 1440, 900, false], ['mobile-390', 390, 844, false], ['reduced-1440', 1440, 900, true], ['reduced-390', 390, 844, true]];
for (const [mode, w, h, rm] of modes) {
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
    const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    if (sw[0] > sw[1]) errors.push(`${mode} ${name}: horizontal scroll ${sw[0]} > ${sw[1]}`);
    const figs = await page.$$('figure.bp--kit');
    let i = 0;
    for (const f of figs) {
      const tag = figs.length > 1 ? `-${++i}` : '';
      if (name === 'how-we-work' && !rm && w >= 1024) {
        // scroll-driven assembly: frames along the pinned track
        const pin = await page.$('.hw-pin');
        const box = await pin.evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, h: el.offsetHeight }; });
        for (const p of [0.05, 0.3, 0.45, 0.65, 1]) {
          await page.evaluate(([t, hh, q]) => scrollTo(0, t + (hh - innerHeight) * q), [box.top, box.h, p]);
          await page.waitForTimeout(400);
          await page.screenshot({ path: `${OUT}/${mode}--${name}-track${Math.round(p * 100)}.png` });
        }
        continue;
      }
      await f.scrollIntoViewIfNeeded();
      await page.waitForTimeout(rm ? 200 : 2200);
      await f.screenshot({ path: `${OUT}/${mode}--${name}${tag}.png` });
      if (w < 1024 && (!tag || tag === '-1')) {
        const b = await f.$('.k-listbtn');
        if (b && await b.isVisible()) {
          await b.click();
          const exp = await b.getAttribute('aria-expanded');
          if (exp !== 'true') errors.push(`${mode} ${name}: aria-expanded not true after click`);
          await f.screenshot({ path: `${OUT}/${mode}--${name}${tag}-list.png` });
          await b.click();
        } else errors.push(`${mode} ${name}: no visible Show as list button`);
      }
    }
    if (!figs.length) errors.push(`${mode} ${name}: no figure`);
    await page.close();
  }
  await ctx.close();
}
await browser.close();
console.log(errors.length ? errors.join('\n') : 'ok, no console errors, no horizontal scroll');
