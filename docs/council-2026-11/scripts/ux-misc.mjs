import { chromium } from 'playwright-core';
const base = 'http://127.0.0.1:4190';
const out = 'docs/council-2026-11/shots-ux/';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const m = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await m.addInitScript(() => { try { localStorage.setItem('ommo-consent', 'denied'); } catch {} });
const p = await m.newPage();
await p.goto(base + '/', { waitUntil: 'load' });
const den = p.locator('[data-consent-choice="denied"]').first();
if (await den.isVisible().catch(() => false)) await den.click();
await p.locator('.menu-btn').click(); await p.waitForTimeout(500);
await p.screenshot({ path: `${out}i-drawer-390.png` });
const d = p.locator('.drawer__body details').first(); await d.locator('summary').click(); await p.waitForTimeout(300);
await p.screenshot({ path: `${out}i-drawer-open-390.png` });
console.log('drawer focus', await p.evaluate(() => document.activeElement?.outerHTML.slice(0, 80)));
await p.keyboard.press('Escape'); await p.waitForTimeout(300);
console.log('drawer closed?', await p.evaluate(() => !document.querySelector('dialog[open], [data-dialog="drawer"][open]')));
// sticky CTA measure
await p.evaluate(() => scrollTo(0, 3000)); await p.waitForTimeout(400);
console.log('fixed els', await p.evaluate(() => [...document.querySelectorAll('body *')].filter(e => getComputedStyle(e).position === 'fixed' && e.offsetHeight > 0).map(e => e.className + ' h=' + e.offsetHeight + ' top=' + Math.round(e.getBoundingClientRect().top))));
await p.screenshot({ path: `${out}i-home-scroll-390.png` });
// HWW at 390: any drawing?
await p.goto(base + '/how-we-work/', { waitUntil: 'load' });
console.log('hww svgs visible at 390', await p.evaluate(() => [...document.querySelectorAll('svg')].filter(s => s.getBoundingClientRect().width > 200).length));
await p.goto(base + '/partner-access/', { waitUntil: 'load' });
await p.screenshot({ path: `${out}i-partner-access-390.png`, fullPage: true });
// tap targets on 390 home
await p.goto(base + '/case-studies/', { waitUntil: 'load' });
console.log('small targets', await p.evaluate(() => [...document.querySelectorAll('main a, main button, main select, main summary')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 24; }).slice(0, 8).map(e => e.tagName + ':' + e.textContent.trim().slice(0, 30) + ' ' + Math.round(e.getBoundingClientRect().height))));
// desktop: diagram label sizes
const dctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const q = await dctx.newPage();
for (const u of ['/what-we-do/campaign-operations/', '/what-we-do/marketing-operations/', '/ai/', '/eventops/']) {
  await q.goto(base + u, { waitUntil: 'load' });
  const r = await q.evaluate(() => { const sizes = []; document.querySelectorAll('.bp--kit svg text, figure svg text').forEach(t => { const r = t.getBoundingClientRect(); if (r.width > 0 && t.textContent.trim()) sizes.push(Math.round(parseFloat(getComputedStyle(t).fontSize) * (t.ownerSVGElement.getBoundingClientRect().width / (t.ownerSVGElement.viewBox.baseVal.width || t.ownerSVGElement.getBoundingClientRect().width)) * 10) / 10); }); sizes.sort((a, b) => a - b); return { n: sizes.length, min: sizes[0], p25: sizes[Math.floor(sizes.length / 4)], med: sizes[Math.floor(sizes.length / 2)] }; });
  console.log('label px', u, JSON.stringify(r));
}
await q.goto(base + '/partner-access/', { waitUntil: 'load' });
await q.screenshot({ path: `${out}i-partner-access-1440.png` });
await b.close();
