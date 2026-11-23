// Draw-on at 400% zoom (320x256) with motion allowed: does every armed figure ever become visible?
import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:4190';
const PAGES = ['/what-we-do/campaign-operations/', '/what-we-do/marketing-operations/', '/what-we-do/omnichannel-strategy-orchestration/', '/what-we-do/omnichannel-activation/', '/what-we-do/media-planning-operations/', '/ai/', '/eventops/'];
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--explicitly-allowed-ports=4190'] });
for (const vp of [{ width: 320, height: 256 }, { width: 390, height: 844 }, { width: 640, height: 360 }]) {
  const ctx = await browser.newContext({ viewport: vp, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  for (const p of PAGES) {
    await page.goto(BASE + p, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const r = await page.evaluate(async () => {
      const figs = [...document.querySelectorAll('[data-k-draw]')];
      const info = figs.map((f) => ({ h: Math.round(f.getBoundingClientRect().height), armed: f.classList.contains('k-armed') }));
      for (let y = 0; y < document.body.scrollHeight; y += 40) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 25)); }
      await new Promise((r) => setTimeout(r, 400));
      return figs.map((f, i) => ({ ...info[i], in: f.classList.contains('is-in') }));
    });
    const stuck = r.filter((f) => f.armed && !f.in);
    console.log(stuck.length ? 'STUCK' : 'ok   ', `${vp.width}x${vp.height}`, p, JSON.stringify(r));
    if (stuck.length && vp.width === 320) { const f = page.locator('[data-k-draw].k-armed:not(.is-in)').first(); await f.evaluate((el) => el.scrollIntoView({ block: 'start' })); await page.waitForTimeout(500); await page.screenshot({ path: `docs/council-2026-11/shots-accessibility/stuck${p.replace(/\//g, '_')}320x256.png` }); }
  }
  await ctx.close();
}
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
