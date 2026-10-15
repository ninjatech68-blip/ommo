// 400% zoom equivalent (320x256) with the consent banner open: Tab N times and screenshot.
import { chromium } from 'playwright-core';
setTimeout(() => process.exit(2), 90000);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const p = await (await b.newContext({ viewport: { width: 320, height: 256 }, reducedMotion: 'reduce' })).newPage();
await p.goto('http://127.0.0.1:4247/'); await p.waitForTimeout(500);
for (let i = 0; i < +(process.argv[2] || 14); i++) { await p.keyboard.press('Tab'); await p.waitForTimeout(80); }
await p.waitForTimeout(1200);
console.log(await p.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(); const h = document.querySelector('.hdr').getBoundingClientRect(), c = document.querySelector('[data-consent]').getBoundingClientRect(); return JSON.stringify({ el: e.innerText.slice(0, 30), r: [Math.round(r.top), Math.round(r.bottom)], hdr: [Math.round(h.top), Math.round(h.bottom)], consent: [Math.round(c.top), Math.round(c.bottom)] }); }));
await p.screenshot({ path: 'docs/reaudit-2026-10/a11y-shots/home-320x256-banner-focus.png' });
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0); process.exit(0);
