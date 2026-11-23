import { chromium } from 'playwright-core';
const out = 'docs/council-2026-11/shots-ux/';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto('http://127.0.0.1:4190/how-we-work/', { waitUntil: 'load' });
const den = p.locator('[data-consent-choice="denied"]').first();
if (await den.isVisible().catch(() => false)) await den.click();
for (const [i, y] of [[0, 600], [1, 1400], [2, 2000], [3, 2600]]) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(900); await p.screenshot({ path: `${out}i-hww-scroll-${i}.png` }); }
await b.close();
