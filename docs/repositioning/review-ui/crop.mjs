// Element crops at 390 for drawings and footer.
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1' })); } catch (e) {} });
const p = await ctx.newPage();
for (const [path, n] of [['/what-we-do/campaign-operations/', 'campops'], ['/what-we-do/marketing-operations/', 'mktops'], ['/eventops/', 'eventops']]) {
  await p.goto('http://127.0.0.1:4173' + path, { waitUntil: 'networkidle' });
  const f = p.locator('.bp-svg:visible, [data-bp-draw]:visible').first(); console.log(n, 'visible drawings', await p.locator('.bp-svg:visible').count(), 'total', await p.locator('.bp-svg').count());
  await f.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
  const info = await f.evaluate((s) => { const r = s.getBoundingClientRect(); const t = [...s.querySelectorAll('text')].map((x) => parseFloat(getComputedStyle(x).fontSize) * (r.width / (s.viewBox.baseVal.width || r.width))); const sc = s.closest('[class*=scroll],figure'); return { w: Math.round(r.width), h: Math.round(r.height), minText: Math.min(...t).toFixed(1), parentScroll: sc ? getComputedStyle(sc).overflowX : null }; });
  console.log(n, JSON.stringify(info));
  await f.locator('xpath=ancestor::figure[1]').screenshot({ path: `docs/repositioning/review-ui/shots/drawing-${n}-390.png` }).catch(() => f.screenshot({ path: `docs/repositioning/review-ui/shots/drawing-${n}-390.png` }));
}
await p.locator('footer').screenshot({ path: 'docs/repositioning/review-ui/shots/footer-390.png' });
await b.close();
