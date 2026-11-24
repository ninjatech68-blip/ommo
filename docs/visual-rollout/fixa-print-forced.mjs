// Fix squad A: print-to-PDF and forced-colours checks for kit drawings.
// Print: loads each page with motion allowed and WITHOUT scrolling (so below-the-fold figures are armed),
// emulates print media, asserts every .k-in is opacity 1 and the desktop drawing shows, then saves a PDF.
// Forced colours: dark high contrast (forcedColors active + dark scheme); asserts the drawing frame keeps its
// authored ground and screenshots the figure. Usage: node docs/visual-rollout/fixa-print-forced.mjs [base]
import { chromium } from 'playwright-core';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
const BASE = process.argv[2] || 'http://127.0.0.1:4195';
const OUT = path.resolve(import.meta.dirname, 'shots-fix-a');
mkdirSync(OUT, { recursive: true });
const PAGES = [['how-we-work', '/how-we-work/'], ['ai', '/ai/'], ['marketing-operations', '/what-we-do/marketing-operations/'], ['campaign-operations', '/what-we-do/campaign-operations/'], ['home-run', '/']];
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const res = [];
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
  for (const [name, url] of PAGES) {
    const p = await ctx.newPage();
    await p.goto(BASE + url, { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    const armed = await p.evaluate(() => document.querySelectorAll('.k-armed').length);
    await p.emulateMedia({ media: 'print' });
    const st = await p.evaluate(() => {
      const ins = [...document.querySelectorAll('figure.bp--kit .k-svg--d .k-in')];
      const hidden = ins.filter((g) => parseFloat(getComputedStyle(g).opacity) < 1).length;
      const d = [...document.querySelectorAll('figure.bp--kit .k-svg--d')].filter((s) => s.getBoundingClientRect().width > 0).length;
      const lists = [...document.querySelectorAll('figure.bp--kit .bp__text')].filter((t) => t.getBoundingClientRect().width > 50).length;
      return { groups: ins.length, hidden, desktopShown: d, listsShown: lists };
    });
    await p.pdf({ path: `${OUT}/print--${name}.pdf`, format: 'A4', printBackground: true });
    res.push(`print ${name}: armed-before-print=${armed} groups=${st.groups} hidden=${st.hidden} desktop-drawings-shown=${st.desktopShown} lists-shown=${st.listsShown} ${st.hidden ? 'FAIL' : 'ok'}`);
    await p.close();
  }
  await ctx.close();
}
for (const scheme of ['dark', 'light']) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', forcedColors: 'active', colorScheme: scheme });
  for (const [name, url] of PAGES) {
    const p = await ctx.newPage();
    await p.goto(BASE + url, { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    const f = await p.$('figure.bp--kit');
    await f.scrollIntoViewIfNeeded();
    const st = await f.evaluate((fig) => {
      const fr = fig.querySelector('.k-frame');
      const t = fig.querySelector('.k-svg--d text');
      return { frameBg: getComputedStyle(fr).backgroundColor, adjust: getComputedStyle(fr).forcedColorAdjust, textFill: getComputedStyle(t).fill };
    });
    await f.screenshot({ path: `${OUT}/forced-${scheme}--${name}.png` });
    res.push(`forced-${scheme} ${name}: frame=${st.frameBg} adjust=${st.adjust} first-label-fill=${st.textFill}`);
    await p.close();
  }
  await ctx.close();
}
await browser.close();
console.log(res.join('\n'));
