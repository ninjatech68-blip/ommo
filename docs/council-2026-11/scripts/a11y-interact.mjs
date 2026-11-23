// Screenshots, draw-on/reduced-motion state, focus walk with indicator check, forced colours.
import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:4190';
const SH = 'docs/council-2026-11/shots-accessibility/';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--explicitly-allowed-ports=4190'] });
async function ctxp(o) { const c = await browser.newContext(o); const p = await c.newPage(); return [c, p]; }
const fig = async (page, sel, file) => { try { const l = page.locator(sel).filter({ visible: true }).first(); await l.scrollIntoViewIfNeeded({ timeout: 5000 }); await page.waitForTimeout(300); await l.screenshot({ path: SH + file, timeout: 8000 }); } catch (e) { console.log('shot fail', file, e.message.slice(0, 120)); } };
const log = (...a) => console.log(...a);

// 1. draw-on states with motion allowed
{
  const [c, page] = await ctxp({ viewport: { width: 1440, height: 900 } });
  await page.goto(BASE + '/what-we-do/campaign-operations/', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const st = await page.evaluate(() => [...document.querySelectorAll('[data-k-draw]')].map((f) => f.className));
  log('motion: figure classes on load', st);
  const f = page.locator('[data-k-draw]').first();
  await f.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(450);
  await f.screenshot({ path: SH + 'co-drawon-mid-1440.png' });
  await page.waitForTimeout(3200);
  await f.screenshot({ path: SH + 'co-drawon-end-1440.png' });
  log('motion: after scroll', await f.evaluate((el) => el.className));
  await c.close();
}
// 2. reduced motion
for (const w of [1440, 390]) {
  const [c, page] = await ctxp({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
  for (const [p, n] of [['/what-we-do/campaign-operations/', 'co'], ['/ai/', 'ai'], ['/what-we-do/media-planning-operations/', 'media']]) {
    await page.goto(BASE + p, { waitUntil: 'load' });
    const armed = await page.evaluate(() => document.querySelectorAll('.k-armed').length);
    const run = await page.evaluate(() => document.getAnimations().length);
    log('reduced', w, p, 'armed', armed, 'running animations', run);
    await fig(page, '[data-k-draw]', `${n}-kit-rm-${w}.png`);
  }
  await page.goto(BASE + '/how-we-work/', { waitUntil: 'load' });
  await fig(page, 'figure.bp', `hww-assembly-rm-${w}.png`);
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await fig(page, '.proof, .chart-card', `home-proof-${w}.png`).catch((e) => log('home proof', e.message));
  await page.goto(BASE + '/case-studies/urology-whitespace-primary-care/', { waitUntil: 'load' });
  await fig(page, '.chart-card', `case-chart-${w}.png`);
  await page.goto(BASE + '/what-we-do/omnichannel-strategy-orchestration/', { waitUntil: 'load' });
  await fig(page, 'svg.chart:visible', `sso-lift-${w}.png`).catch((e) => log('lift', e.message));
  await c.close();
}
// 3. smallest-text widths
for (const w of [1024, 320]) {
  const [c, page] = await ctxp({ viewport: { width: w, height: 800 }, reducedMotion: 'reduce' });
  await page.goto(BASE + '/what-we-do/media-planning-operations/', { waitUntil: 'load' });
  await fig(page, '[data-k-draw]', `media-kit-${w}.png`);
  const min = await page.evaluate(() => { let m = 99; for (const t of document.querySelectorAll('.k-svg text, svg.chart text')) { const b = t.getBoundingClientRect(); if (!b.width) continue; const s = parseFloat(getComputedStyle(t).fontSize) * t.getScreenCTM().a; if (s < m) m = s; } return m.toFixed(1); });
  log('min svg text px at', w, min);
  await c.close();
}
// 4. focus walk with indicator detection
for (const w of [1440, 390]) {
  const [c, page] = await ctxp({ viewport: { width: w, height: 900 }, reducedMotion: 'no-preference' });
  for (const p of ['/', '/what-we-do/campaign-operations/', '/case-studies/', '/case-studies/urology-whitespace-primary-care/', '/who-we-serve/pharmaceuticals/', '/what-we-do/media-planning-operations/']) {
    await page.goto(BASE + p, { waitUntil: 'load' });
    let stops = 0, noInd = 0, lifted = 0, shot = false; const seen = new Set(); const bad = [];
    for (let i = 0; i < 160; i++) {
      await page.keyboard.press('Tab');
      const r = await page.evaluate(() => {
        const a = document.activeElement; if (!a || a === document.body) return null;
        const cs = getComputedStyle(a); const id = a.outerHTML.slice(0, 90);
        const ol = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
        const bs = cs.boxShadow !== 'none';
        const card = a.closest('.card'); const lift = card ? getComputedStyle(card).transform : 'none';
        const after = getComputedStyle(a, '::after'); const afOl = after.outlineStyle !== 'none' && parseFloat(after.outlineWidth) > 0;
        return { id, ok: ol || bs || afOl || cs.textDecorationLine.includes('underline'), lift: lift !== 'none', cls: a.className, stretched: a.classList.contains('stretched') };
      });
      if (!r) continue; if (seen.has(r.id)) break; seen.add(r.id); stops++;
      if (!r.ok) { noInd++; bad.push(r.id); }
      if (r.lift) lifted++;
      if (r.stretched && !shot && w === 1440) { shot = true; await page.waitForTimeout(350); const n = p.replace(/\//g, '_'); await page.locator(':focus').evaluate((el) => el.closest('.card').scrollIntoView({ block: 'center' })); await page.waitForTimeout(350); await page.locator(':focus').evaluate(() => 0); await page.screenshot({ path: SH + `focus-card${n}-1440.png` }); }
    }
    log('focus', w, p, 'stops', stops, 'noIndicator', noInd, 'lifted cards', lifted, bad.slice(0, 3).join(' || '));
  }
  await c.close();
}
// 5. forced colours
{
  const [c, page] = await ctxp({ viewport: { width: 1440, height: 900 }, forcedColors: 'active', reducedMotion: 'reduce' });
  await page.goto(BASE + '/what-we-do/campaign-operations/', { waitUntil: 'load' });
  await fig(page, '[data-k-draw]', 'co-kit-forced-1440.png');
  await page.goto(BASE + '/case-studies/urology-whitespace-primary-care/', { waitUntil: 'load' });
  await fig(page, '.chart-card', 'case-chart-forced-1440.png');
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await fig(page, '.chart-card', 'home-chart-forced-1440.png').catch(() => {});
  await c.close();
}
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
