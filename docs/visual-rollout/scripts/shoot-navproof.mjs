// Nav + proof squad: header states and proof sections.
// Usage: node docs/visual-rollout/scripts/shoot-navproof.mjs <base-url> <prefix>   e.g. http://127.0.0.1:4195 after
import { chromium } from 'playwright-core';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
const BASE = process.argv[2] || 'http://127.0.0.1:4190';
const PRE = process.argv[3] || 'before';
const OUT = path.resolve(import.meta.dirname, '..', 'shots-navproof');
mkdirSync(OUT, { recursive: true });
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const want = (k) => !ONLY || ONLY.includes(k);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const notes = [];
const seed = () => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: document.body && document.body.getAttribute('data-consent-version'), at: new Date().toISOString() })); } catch (e) {} };
async function newPage(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', deviceScaleFactor: 1, bypassCSP: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => notes.push(`${w}: ${e.message}`));
  return { ctx, page };
}
async function go(page, url) {
  await page.goto(BASE + url, { waitUntil: 'load' });
  await page.addStyleTag({ content: '[data-consent]{display:none!important}' }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
}
// ---- nav
if (want('nav')) for (const [w, h] of [[1440, 900], [1280, 800], [1024, 768], [390, 844]]) {
  const { ctx, page } = await newPage(w, h);
  await go(page, '/what-we-do/campaign-operations/');
  await page.screenshot({ path: `${OUT}/${PRE}-nav-${w}-closed.png`, clip: { x: 0, y: 0, width: w, height: 120 } });
  const desktop = await page.evaluate(() => !!document.querySelector('[data-mega]') && document.querySelector('[data-mega]').offsetParent !== null);
  if (desktop) {
    for (const m of ['services', 'industries']) {
      await page.click(`[aria-controls="mega-${m}"]`);
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${OUT}/${PRE}-nav-${w}-mega-${m}.png` });
      await page.keyboard.press('Escape');
    }
    // hover a plain link
    const link = page.locator('.nav__link').first();
    await link.hover(); await page.waitForTimeout(200);
    await page.screenshot({ path: `${OUT}/${PRE}-nav-${w}-hover.png`, clip: { x: 0, y: 0, width: w, height: 90 } });
    await page.mouse.move(w / 2, 600);
    // keyboard focus: tab to the services button
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.locator('[aria-controls="mega-services"]').focus();
    await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
    await page.waitForTimeout(100);
    await page.screenshot({ path: `${OUT}/${PRE}-nav-${w}-focus.png`, clip: { x: 0, y: 0, width: w, height: 90 } });
    // scrolled (sticky)
    await page.mouse.wheel(0, 1400); await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/${PRE}-nav-${w}-scrolled.png`, clip: { x: 0, y: 0, width: w, height: 140 } });
  } else {
    await page.click('.menu-btn');
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/${PRE}-nav-${w}-drawer.png` });
    await page.locator('.drawer summary').first().click();
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${OUT}/${PRE}-nav-${w}-drawer-open.png`, fullPage: false });
    await page.keyboard.press('Escape');
    await page.mouse.wheel(0, 1400); await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/${PRE}-nav-${w}-scrolled.png`, clip: { x: 0, y: 0, width: w, height: 120 } });
  }
  await ctx.close();
}
// ---- proof
const PROOF = [
  ['svc-campaign', '/what-we-do/campaign-operations/', '#proof'],
  ['svc-media', '/what-we-do/media-planning-operations/', '#proof'],
  ['svc-lifecycle', '/what-we-do/lifecycle-optimization/', '#proof'],
  ['eventops', '/eventops/', '#proof'],
  ['wwd', '/what-we-do/', '#proof'],
  ['ind-pharma', '/who-we-serve/pharmaceuticals/', '#proof'],
  ['ind-animal', '/who-we-serve/animal-health/', '#proof'],
  ['home', '/', 'section[aria-labelledby="proof-h"]'],
  ['case', '/case-studies/urology-whitespace-primary-care/', 'CASESTATS'],
  ['case2', '/case-studies/mid-year-vendor-transition/', 'CASESTATS'],
  ['hub', '/case-studies/', 'HUB'],
];
if (want('proof')) for (const [w, h] of [[1440, 900], [1024, 768], [390, 844]]) {
  const { ctx, page } = await newPage(w, h);
  for (const [name, url, sel] of PROOF) {
    if (process.env.PAGES && !process.env.PAGES.split(',').includes(name)) continue;
    await go(page, url);
    await page.addStyleTag({ content: '.hdr{position:static!important} .sticky-cta{display:none!important}' });
    let el;
    if (sel === 'CASESTATS') el = page.locator('main section').nth(1);
    else if (sel === 'HUB') el = page.locator('[data-filter-list], .case-grid, .grid').filter({ has: page.locator('.case-tile') }).first();
    else el = page.locator(sel).first();
    if (!(await el.count())) { notes.push(`${name}: no ${sel}`); continue; }
    await el.scrollIntoViewIfNeeded();
    const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    if (sw[0] > sw[1]) notes.push(`${w} ${name}: horizontal scroll ${sw[0]} > ${sw[1]}`);
    const b = await el.boundingBox();
    const shotH = Math.min(b.height, 2600);
    await page.screenshot({ path: `${OUT}/${PRE}-proof-${name}-${w}.png`, fullPage: true, clip: { x: 0, y: b.y + (await page.evaluate(() => scrollY)), width: w, height: shotH } });
  }
  await ctx.close();
}
await browser.close();
console.log(notes.join('\n') || 'ok');
