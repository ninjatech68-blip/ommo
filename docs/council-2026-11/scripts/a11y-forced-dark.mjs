// Forced colours with a dark scheme (like Windows "Night sky"/"Aquatic"): kit drawings, charts, gradient numerals.
import { chromium } from 'playwright-core';
const SH = 'docs/council-2026-11/shots-accessibility/';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--explicitly-allowed-ports=4190'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, forcedColors: 'active', colorScheme: 'dark', reducedMotion: 'reduce' });
const page = await ctx.newPage();
const shot = async (url, sel, file) => { await page.goto('http://127.0.0.1:4190' + url, { waitUntil: 'load' }); const l = page.locator(sel).filter({ visible: true }).first(); await l.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  const bg = await l.evaluate((el) => getComputedStyle(el.querySelector('.k-frame') || el).backgroundColor); const t = await l.evaluate((el) => { const x = el.querySelector('svg text'); return x ? getComputedStyle(x).fill : null; });
  console.log(file, 'frame bg', bg, 'first svg text fill', t); await l.screenshot({ path: SH + file }); };
await shot('/what-we-do/campaign-operations/', '[data-k-draw]', 'co-kit-forced-dark-1440.png');
await shot('/what-we-do/lifecycle-optimization/', '.chart-card', 'lc-chart-forced-dark-1440.png');
await shot('/how-we-work/', 'figure.bp', 'hww-forced-dark-1440.png');
await shot('/', '.proof', 'home-proof-forced-dark-1440.png');
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
