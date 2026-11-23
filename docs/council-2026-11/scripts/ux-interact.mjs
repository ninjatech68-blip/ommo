import { chromium } from 'playwright-core';
const base = 'http://127.0.0.1:4190';
const out = 'docs/council-2026-11/shots-ux/';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
await p.goto(base + '/', { waitUntil: 'load' });
const den = p.locator('[data-consent-choice="denied"]').first();
if (await den.isVisible().catch(() => false)) await den.click();
// offer track scroll
const top = await p.evaluate(() => { const t = document.querySelector('[data-offer-track]'); const r = t.getBoundingClientRect(); return { y: r.top + scrollY, h: r.height }; });
console.log('offer track', top);
for (let i = 0; i <= 5; i++) {
  const y = top.y - 100 + Math.round(i * (top.h) / 5);
  await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(700);
  const open = await p.evaluate(() => [...document.querySelectorAll('.offer__item')].map(e => e.classList.contains('is-open') ? 1 : 0).join(''));
  await p.screenshot({ path: `${out}i-home-offer-scroll-${i}.png` });
  console.log('scroll', i, y, 'open', open);
}
// mega menu hover
await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
await p.locator('[aria-controls="mega-services"]').click(); await p.waitForTimeout(500);
console.log('mega expanded', await p.locator('[aria-controls="mega-services"]').getAttribute('aria-expanded'));
await p.screenshot({ path: `${out}i-mega-services-1440.png` });
await p.keyboard.press('Escape'); await p.waitForTimeout(200);
console.log('after esc', await p.locator('[aria-controls="mega-services"]').getAttribute('aria-expanded'), 'focus', await p.evaluate(() => document.activeElement?.textContent?.trim().slice(0,30)));
await p.locator('[aria-controls="mega-industries"]').click(); await p.waitForTimeout(500);
await p.screenshot({ path: `${out}i-mega-industries-1440.png` });
await p.mouse.click(700, 800); await p.waitForTimeout(300);
console.log('after outside click', await p.locator('[aria-controls="mega-industries"]').getAttribute('aria-expanded'));
// keyboard tab focus
await p.goto(base + '/what-we-do/campaign-operations/', { waitUntil: 'load' });
const seq = [];
for (let i = 0; i < 12; i++) { await p.keyboard.press('Tab'); seq.push(await p.evaluate(() => { const a = document.activeElement; const cs = getComputedStyle(a); return (a.tagName + ':' + (a.textContent || a.getAttribute('aria-label') || '').trim().slice(0, 25) + ' outline=' + cs.outlineStyle + '/' + cs.outlineWidth + ' shadow=' + (cs.boxShadow !== 'none')); })); if (i === 0 || i === 3) await p.screenshot({ path: `${out}i-focus-tab${i}-1440.png` }); }
console.log(seq.join('\n'));
await b.close();
