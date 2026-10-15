// QA scratch: screenshots of specific states.
import { chromium } from 'playwright-core';
const exe = process.env.BROWSER === 'msedge' ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = process.env.OUT;
const b = await chromium.launch({ executablePath: exe });
for (const w of [320, 390]) {
  const c = await b.newContext({ viewport: { width: w, height: w === 320 ? 568 : 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const p = await c.newPage();
  await p.goto('http://127.0.0.1:4173/what-we-do/campaign-operations/');
  await p.evaluate(() => window.scrollTo(0, 1200)); await p.waitForTimeout(600);
  const z = await p.evaluate(() => { const s = document.querySelector('[data-sticky-cta]'); const b = document.querySelector('[data-consent]'); const r = s.getBoundingClientRect(); const top = document.elementFromPoint(r.left + 20, r.top + r.height / 2); return { sticky: getComputedStyle(s).zIndex, banner: getComputedStyle(b).zIndex, topEl: top?.closest('[data-consent]') ? 'banner' : top?.closest('[data-sticky-cta]') ? 'sticky' : top?.tagName }; });
  console.log(w, JSON.stringify(z));
  await p.screenshot({ path: `${OUT}/consent-sticky-${w}.png` });
  await c.close();
}
// mega menu stays open after same-page group link
const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
await c.addInitScript(() => localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })));
const p = await c.newPage();
await p.goto('http://127.0.0.1:4173/what-we-do/');
await p.click('button[aria-controls="mega-services"]'); await p.waitForTimeout(300);
await p.click('#mega-services a[href="/what-we-do/#wwd-growth"]'); await p.waitForTimeout(1200);
await p.mouse.move(700, 800); await p.waitForTimeout(800);
console.log('mega visible after click + mouse away:', await p.isVisible('#mega-services'));
await p.screenshot({ path: `${OUT}/mega-stays-open.png` });
// hover-opened
await p.goto('http://127.0.0.1:4173/what-we-do/');
await p.hover('button[aria-controls="mega-services"]'); await p.waitForTimeout(400);
await p.click('#mega-services a[href="/what-we-do/#wwd-marketing-media"]'); await p.waitForTimeout(1200);
console.log('hover-opened mega visible after link click (pointer still over panel):', await p.isVisible('#mega-services'));
await b.close();
