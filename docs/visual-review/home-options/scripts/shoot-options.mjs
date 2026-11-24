// Review-only: screenshots of the static mockup (../index.html over file://).
// shots/<v>-1440.png: the desktop frame at a 1440 viewport. shots/<v>-390.png: the 390 px phone frame.
// Also checks the page itself at a 390 viewport for horizontal scroll.
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const URL = pathToFileURL(path.resolve(import.meta.dirname, '../index.html')).href;
const OUT = path.resolve(import.meta.dirname, '../shots');
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const errors = [];
try {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`${w}: ${m.text()}`); });
    page.on('requestfailed', (r) => errors.push(`${w}: failed ${r.url()}`));
    await page.goto(URL, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    console.log(w, 'scrollWidth', sw[0], 'clientWidth', sw[1], sw[0] > sw[1] ? 'H-SCROLL!' : 'ok');
    if (w === 1440) {
      for (const f of await page.$$('[data-shot]')) {
        const id = await f.getAttribute('data-shot');
        const site = await f.$('.site');
        const dims = await site.evaluate((el) => ({
          w: Math.round(el.getBoundingClientRect().width),
          h: Math.round(el.getBoundingClientRect().height),
          secs: [...el.querySelectorAll('main > section')].map((s) => Math.round(s.getBoundingClientRect().height)),
          over: [...el.querySelectorAll('*')].filter((n) => !(n instanceof SVGElement) && n.clientWidth > 0 && n.scrollWidth > n.clientWidth + 1).slice(0, 5).map((n) => n.className),
        }));
        console.log(' ', id, JSON.stringify(dims));
        await site.screenshot({ path: `${OUT}/${id}.png` });
      }
    }
    await ctx.close();
  }
} finally { await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); }
console.log(errors.length ? errors.join('\n') : 'no console errors, no failed requests');
process.exit(0);
