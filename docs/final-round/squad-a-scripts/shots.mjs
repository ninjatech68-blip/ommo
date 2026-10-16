// Squad A: before/after screenshots. node shots.mjs <base-url> <outDir> <tag>
// Full-page captures of 4 pages at 1440 and 390 (consent stored as declined so the bar does not cover content),
// plus the How we work drawing at 7 positions over its 220%-of-screen pinned scroll (1440x900) and the home offer track at 5 positions.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const [BASE, OUT, TAG] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const PAGES = { home: '/', hww: '/how-we-work/', service: '/what-we-do/campaign-operations/', case: '/case-studies/oncology-co-commercialized-launch/' };
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
async function open(path, vp, opts = {}) {
  const ctx = await browser.newContext({ viewport: vp, ...opts });
  await ctx.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: false, version: document.body.getAttribute('data-consent-version'), at: new Date().toISOString() })); } catch (e) {} }); });
  const page = await ctx.newPage();
  await page.goto(BASE + path, { waitUntil: 'load' });
  await page.reload({ waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(800);
  return { ctx, page };
}
if (process.env.ONLY !== 'seq') for (const [k, p] of Object.entries(PAGES)) for (const w of [1440, 390]) {
  const { ctx, page } = await open(p, { width: w, height: w > 500 ? 900 : 844 });
  await page.screenshot({ path: `${OUT}/${TAG}-${k}-${w}-fold.png` });
  // Walk the page so reveal-on-scroll content is shown, then capture it whole.
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 600) { await page.evaluate((yy) => scrollTo(0, yy), y); await page.waitForTimeout(60); }
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${TAG}-${k}-${w}-full.png`, fullPage: true });
  console.log(k, w, 'height', H);
  await ctx.close();
}
for (const [name, path, sel, frac, span] of [['hww', '/how-we-work/', '#assembly', [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.98], 1980], ['offer', '/', '[data-offer-track]', [0, 0.25, 0.5, 0.75, 0.98]]]) {
  const { ctx, page } = await open(path, { width: 1440, height: 900 });
  const box = await page.evaluate((s) => { const e = document.querySelector(s); return { top: e.getBoundingClientRect().top + scrollY, h: e.offsetHeight }; }, sel);
  let i = 0;
  for (const f of frac) {
    await page.evaluate((y) => scrollTo(0, y), Math.round(box.top - 69 + f * (span || Math.max(0, box.h - 831))));
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/${TAG}-${name}-seq${i++}.png` });
  }
  console.log(name, 'section', box.h);
  await ctx.close();
}
await browser.close();
