// Idle and scroll frame check at 4x CPU (desktop): rAF rate with no input, consent state, and running animations.
import { chromium } from 'playwright-core';
const V = { before: 'http://127.0.0.1:4173', after: 'http://127.0.0.1:4190' };
const path = process.env.P || '/what-we-do/campaign-operations/';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
for (const v of ['before', 'after', 'before', 'after']) {
  const ctx = await b.newContext({ viewport: { width: 1350, height: 940 } });
  await ctx.route('**/api/**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204, body: '' }));
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  await page.goto(V[v] + path, { waitUntil: 'load' }); await page.waitForTimeout(1500);
  const consentBefore = await page.evaluate(() => { const c = document.querySelector('[data-consent]'); return c ? !c.hidden : null; });
  await page.locator('[data-consent-choice]').first().click({ timeout: 1000 }).catch(() => {});
  await page.waitForTimeout(500);
  const consentAfter = await page.evaluate(() => { const c = document.querySelector('[data-consent]'); return c ? !c.hidden : null; });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const rate = async () => page.evaluate(() => new Promise((res) => { const g = []; let last = performance.now(); const t0 = last; const loop = (t) => { g.push(t - last); last = t; if (t - t0 < 2000) requestAnimationFrame(loop); else res({ fps: +(1000 * g.length / (t - t0)).toFixed(1), over33: g.filter((x) => x > 33.4).length }); }; requestAnimationFrame(loop); }));
  const idle = await rate();
  await page.mouse.move(675, 470);
  const scrollP = rate(); for (let y = 0; y < 1800; y += 100) { await page.mouse.wheel(0, 100); await page.waitForTimeout(16); } const sc = await scrollP;
  const anims = await page.evaluate(() => document.getAnimations().map((a) => `${a.animationName || a.transitionProperty || a.constructor.name} on ${a.effect?.target?.tagName}.${a.effect?.target?.getAttribute?.('class') || ''}`).slice(0, 5));
  console.log(v, path, 'consent shown before/after click', consentBefore, consentAfter, 'idle', JSON.stringify(idle), 'scroll', JSON.stringify(sc), 'anims', anims.join('; '));
  await ctx.close();
}
await b.close();
