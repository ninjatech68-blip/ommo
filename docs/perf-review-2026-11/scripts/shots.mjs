// Screenshots of every kit figure for the "After fixes" check (27 Nov 2026).
// Usage: node shots.mjs <baseUrl> <outDir>
// Per page: the figure at 1440 and 390 px (after the draw-on has finished), 1440 with reduced motion,
// 1440 in print media and 1440 in forced colours. On /how-we-work/ (scroll-driven pin) the page is
// scrolled to the end of the pin, so the assembly is complete. Fixed and sticky overlays are hidden.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [BASE, OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const PAGES = { home: '/', service: '/what-we-do/campaign-operations/', hww: '/how-we-work/', ai: '/ai/' };
const MODES = {
  d1440: { viewport: { width: 1440, height: 900 } },
  m390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  rm1440: { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' },
  print1440: { viewport: { width: 1440, height: 900 }, media: 'print' },
  fc1440: { viewport: { width: 1440, height: 900 }, forcedColors: 'active' },
};
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
for (const [mk, m] of Object.entries(MODES)) for (const [pk, path] of Object.entries(PAGES)) {
  const ctx = await browser.newContext({ viewport: m.viewport, deviceScaleFactor: m.deviceScaleFactor || 1, isMobile: !!m.isMobile, hasTouch: !!m.hasTouch, reducedMotion: m.reducedMotion || 'no-preference', forcedColors: m.forcedColors || 'none' });
  await ctx.route('**/api/**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204, body: '' }));
  const page = await ctx.newPage();
  await page.goto(BASE + path, { waitUntil: 'load' });
  await page.locator('[data-consent-choice]').first().click({ timeout: 1000 }).catch(() => {});
  if (m.media) await page.emulateMedia({ media: m.media });
  const figs = page.locator('figure[data-k-draw]');
  const n = await figs.count();
  for (let i = 0; i < n; i++) {
    const f = figs.nth(i);
    if (pk === 'hww' && !m.media) {
      await page.evaluate(() => { const p = document.querySelector('#assembly'); const r = p.getBoundingClientRect(); window.scrollTo(0, r.bottom + scrollY - innerHeight); });
    } else await f.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(2500);
    // Hide fixed and sticky overlays (header, mobile CTA bar) that would otherwise be stitched over a tall figure.
    await f.evaluate((fig) => { for (const el of document.querySelectorAll('body *')) { if (el.contains(fig) || fig.contains(el)) continue; const pos = getComputedStyle(el).position; if (pos === 'fixed' || pos === 'sticky') el.style.visibility = 'hidden'; } });
    await f.screenshot({ path: join(OUT, `${pk}-${i}-${mk}.png`), animations: 'allow' });
  }
  console.log(mk, pk, n, 'figure(s)');
  await ctx.close();
}
await browser.close(); process.exit(0);
