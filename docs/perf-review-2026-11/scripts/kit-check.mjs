// Behaviour check for the kit perf fixes: which drawing is live, draw-on state, list button, print swap.
// Usage: node kit-check.mjs <baseUrl>
import { chromium } from 'playwright-core';
const BASE = process.argv[2];
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const state = (p) => p.evaluate(() => [...document.querySelectorAll('figure[data-k-draw]')].map((f) => ({ cls: f.className.replace(/bp bp--kit k-fig ?/, ''), live: [...f.querySelectorAll('.k-frame > svg')].map((s) => s.classList.contains('k-svg--d') ? 'd' : 'm').join(','), tpl: !!f.querySelector('template.k-tpl'), shown: f.querySelector('.k-frame > svg') && getComputedStyle(f.querySelector('.k-frame > svg')).display, opacity: f.querySelector('.k-frame > svg') && getComputedStyle(f.querySelector('.k-frame > svg')).opacity, btn: !f.querySelector('.k-listbtn').hidden })));
for (const [name, opt] of Object.entries({ desktop: { viewport: { width: 1440, height: 900 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } })) {
  const ctx = await b.newContext(opt); const p = await ctx.newPage();
  await p.goto(BASE + '/what-we-do/campaign-operations/', { waitUntil: 'load' });
  console.log(name, 'load', JSON.stringify(await state(p)));
  await p.evaluate(() => document.querySelector('figure[data-k-draw]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(400);
  console.log(name, 'mid', JSON.stringify(await state(p)));
  await p.waitForTimeout(1500);
  console.log(name, 'end', JSON.stringify(await state(p)));
  if (name === 'phone') {
    await p.click('.k-listbtn'); const t = await p.evaluate(() => { const l = document.querySelector('.bp__text'); return [document.querySelector('.k-listbtn').getAttribute('aria-expanded'), getComputedStyle(l).position]; });
    console.log('phone list open', t);
    await p.evaluate(() => window.dispatchEvent(new Event('beforeprint'))); console.log('phone beforeprint', JSON.stringify(await state(p)));
    await p.evaluate(() => window.dispatchEvent(new Event('afterprint'))); console.log('phone afterprint', JSON.stringify(await state(p)));
    await p.setViewportSize({ width: 1440, height: 900 }); await p.waitForTimeout(200); console.log('resized to desktop', JSON.stringify(await state(p)));
  }
  // accessibility tree: the figure exposes the text equivalent only once
  const snap = await p.locator('figure[data-k-draw]').first().ariaSnapshot();
  console.log(name, 'aria lines', snap.split('\n').length, 'svg in tree:', /img|graphics/.test(snap));
  await ctx.close();
}
await b.close(); process.exit(0);
