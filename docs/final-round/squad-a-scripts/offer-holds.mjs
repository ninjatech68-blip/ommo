// Squad A: the home offer track at each group's hold position (where a title click lands), 1440x900.
//   node offer-holds.mjs <base-url> <outDir> <tag>
import { chromium } from 'playwright-core';
const [BASE, OUT, TAG] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(BASE + '/', { waitUntil: 'load' }); await page.waitForTimeout(1200);
const g = await page.evaluate(() => { const t = document.querySelector('[data-offer-track]'); const f = t.querySelector('.offer__frame'); const n = document.querySelectorAll('[data-offer] .offer__item').length;
  return { top: parseFloat(t.style.getPropertyValue('--offer-top')), docTop: t.getBoundingClientRect().top + scrollY, step: parseFloat(t.style.getPropertyValue('--offer-step')) || (t.offsetHeight - f.offsetHeight) / n, n, range: t.offsetHeight - f.offsetHeight }; });
for (let i = 0; i < g.n; i++) {
  await page.evaluate((y) => scrollTo(0, y), Math.round(g.docTop - g.top + i * g.step + g.step * 0.2));
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/${TAG}-offer-hold${i + 1}.png` });
}
console.log(JSON.stringify(g));
await browser.close();
