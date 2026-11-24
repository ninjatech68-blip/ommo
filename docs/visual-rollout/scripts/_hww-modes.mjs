import { chromium } from 'playwright-core';
const B = 'http://127.0.0.1:4198';
const OUT = 'docs/visual-rollout/shots-hww';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, bypassCSP: true });
await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: 99, at: 'shot' })); } catch {} });
const p = await ctx.newPage();
for (const h of ['#workflow', '#team', '#stage-07', '#stage-01', '#stages']) {
  await p.goto(B + '/how-we-work/' + h, { waitUntil: 'load' }); await p.waitForTimeout(900);
  const r = await p.evaluate((hs) => { const t = document.getElementById(hs.slice(1)); return t ? Math.round(t.getBoundingClientRect().top) : 'MISSING'; }, h);
  console.log(h, 'top', r);
}
await p.goto(B + '/how-we-work/', { waitUntil: 'load' });
await p.emulateMedia({ media: 'print' }); await p.waitForTimeout(300);
await p.screenshot({ path: `${OUT}/after--print-1440--full.png`, fullPage: true });
console.log('print svg-d visible', await p.$eval('#workflow .k-svg--d', (e) => getComputedStyle(e).display), 'list', await p.$eval('#workflow .bp__text', (e) => getComputedStyle(e).position));
await p.emulateMedia({ media: 'screen', forcedColors: 'active', reducedMotion: 'reduce' }); await p.waitForTimeout(300);
const f = await p.$('#workflow'); await f.screenshot({ path: `${OUT}/after--forced-1440--workflow.png` });
// a11y quick: heading outline
console.log(await p.$$eval('main h2, main h3, main h4', (hs) => hs.map((h) => h.tagName + ' ' + h.textContent.trim().slice(0, 40)).join('\n')));
await b.close();
