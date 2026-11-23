// Print media: are armed (not yet seen) kit drawings printed blank?
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--explicitly-allowed-ports=4190'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:4190/ai/', { waitUntil: 'load' });
await page.waitForTimeout(300);
await page.emulateMedia({ media: 'print' });
const r = await page.evaluate(() => { const f = document.querySelector('[data-k-draw]'); const e = f.querySelector('.k-in'); return { cls: f.className, opacity: e && getComputedStyle(e).opacity }; });
console.log('print', JSON.stringify(r));
await page.pdf({ path: 'docs/council-2026-11/shots-accessibility/ai-print.pdf', format: 'A4' }).catch((e) => console.log('pdf', e.message));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
