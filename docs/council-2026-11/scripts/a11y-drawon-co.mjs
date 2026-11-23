// Re-test the Campaign Operations draw-on at 320x256: slow scroll, then park the figure in view.
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--explicitly-allowed-ports=4190'] });
for (let run = 0; run < 3; run++) {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 256 }, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4190/what-we-do/campaign-operations/', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const r = await page.evaluate(async (run) => {
    const f = document.querySelector('[data-k-draw]');
    const armed = f.classList.contains('k-armed');
    if (run < 2) { for (let y = 0; y < document.body.scrollHeight; y += 20) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } }
    else { f.scrollIntoView({ block: 'start' }); await new Promise((r) => setTimeout(r, 300)); window.scrollBy(0, 300); await new Promise((r) => setTimeout(r, 800)); }
    const b = f.getBoundingClientRect();
    return { armed, in: f.classList.contains('is-in'), top: Math.round(b.top + scrollY), h: Math.round(b.height), doc: document.body.scrollHeight };
  }, run);
  console.log('run', run, JSON.stringify(r));
  if (run === 2) await page.screenshot({ path: 'docs/council-2026-11/shots-accessibility/co-drawon-320x256-parked.png' });
  await ctx.close();
}
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
