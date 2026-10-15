import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', deviceScaleFactor: 1 });
await ctx.addInitScript(() => localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: 't' })));
const page = await ctx.newPage();
const S = process.env.SP;
await page.goto('http://127.0.0.1:4173/what-we-do/audience-journey-strategy/');
await (await page.$('.cta-band')).screenshot({ path: S + '/cta390.png' });
// sample pixel colours behind paragraph text by hiding text
await page.evaluate(() => { document.querySelectorAll('.cta-band *').forEach((e) => { e.style.setProperty('color', 'transparent', 'important'); e.style.setProperty('border-color', 'transparent', 'important'); e.style.setProperty('background', 'transparent', 'important'); }); });
const box = await (await page.$('.cta-band p')).boundingBox();
const btn = await (await page.$('.cta-band .btn--secondary-dark, .cta-band .btn--secondary')).boundingBox();
await page.screenshot({ path: S + '/cta390-bg.png', clip: { x: 0, y: box.y - 10, width: 390, height: btn.y + btn.height - box.y + 20 } });
console.log(JSON.stringify({ box, btn }));
await page.goto('http://127.0.0.1:4173/about/');
console.log(await page.evaluate(() => { const k = document.querySelector('.phero .kicker'); const s = getComputedStyle(k); return s.backgroundImage + ' | color ' + s.color; }));
await b.close();
