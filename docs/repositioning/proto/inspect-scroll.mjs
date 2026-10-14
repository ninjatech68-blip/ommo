// Scratch: does scrolling through the pinned ("freeze") section advance the open panel on indegene.com?
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('https://www.indegene.com/', { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(5000);
const y0 = await page.evaluate(() => { const s = [...document.querySelectorAll('h2')].find(e => /what we offer/i.test(e.textContent)).closest('section'); return s.getBoundingClientRect().top + scrollY; });
const out = [];
for (let d = -200; d <= 3200; d += 200) {
  await page.evaluate(y => window.scrollTo(0, y), y0 + d);
  await page.waitForTimeout(500);
  out.push(await page.evaluate(() => { const s = [...document.querySelectorAll('h2')].find(e => /what we offer/i.test(e.textContent)).closest('section'); const b = [...s.querySelectorAll('[aria-expanded="true"]')].map(x => x.textContent.trim().slice(0, 14)); return Math.round(s.getBoundingClientRect().top) + ' ' + b.join(','); }));
}
console.log(out.join('\n'));
const pin = await page.evaluate(() => { const s = [...document.querySelectorAll('h2')].find(e => /what we offer/i.test(e.textContent)).closest('section'); let p = s.parentElement; return [s.parentElement.className, getComputedStyle(s).position, s.parentElement.style.cssText.slice(0, 200)]; });
console.log(pin);
// focus ring on a pill
await page.evaluate(y => window.scrollTo(0, y), y0);
await page.locator('.oap-item-closed .oap-trigger').first().focus();
await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
console.log(await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return [document.activeElement.className, s.outline, s.outlineOffset].join(' | '); }));
await browser.close();
