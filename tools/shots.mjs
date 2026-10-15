// Visual review screenshots against the running dev server (default :4173).
//   node tools/shots.mjs [outDir]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const BASE = process.env.BASE || 'http://127.0.0.1:4173';
const OUT = process.argv[2] || 'qa-artifacts/shots';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const errors = [];
async function open(path, vp) {
  const ctx = await browser.newContext({ viewport: vp });
  await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: false, version: '2026-10-v1' })); } catch (e) {} });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${path}: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`${path}: ${e.message}`));
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page };
}
const shot = async (page, name, full = false) => page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });

// First views
for (const [n, vp] of [['1440x900', { width: 1440, height: 900 }], ['1366x768', { width: 1366, height: 768 }], ['1920x1080', { width: 1920, height: 1080 }]]) {
  const { ctx, page } = await open('/', vp); await shot(page, `home-first-${n}`); await ctx.close();
}
// Explode sequence at 1440x900
{
  const { ctx, page } = await open('/', { width: 1440, height: 900 });
  const top = await page.evaluate(() => document.querySelector('[data-xp]').getBoundingClientRect().top + scrollY);
  for (const f of [0, 0.3, 0.5, 0.65, 0.8, 1.0]) {
    await page.evaluate((y) => window.scrollTo(0, y), top + f * 900 * 2.2);
    await page.waitForTimeout(900);
    await shot(page, `xp-${String(Math.round(f * 100)).padStart(3, '0')}`);
  }
  await ctx.close();
}
// Explode, finished, on a smaller laptop
{
  const { ctx, page } = await open("/", { width: 1280, height: 720 });
  const top = await page.evaluate(() => document.querySelector("[data-xp]").getBoundingClientRect().top + scrollY);
  await page.evaluate((y) => window.scrollTo(0, y), top + 720 * 2.4);
  await page.waitForTimeout(900);
  await shot(page, "xp-1280-end"); await ctx.close();
}
// Full pages
for (const [path, name] of [['/', 'home'], ['/contact/', 'contact'], ['/what-we-do/campaign-operations/', 'service'], ['/ai/', 'ai'], ['/how-we-work/', 'how'], ['/eventops/', 'eventops'], ['/who-we-serve/pharmaceuticals/', 'industry'], ['/case-studies/', 'cases'], ['/about/', 'about']]) {
  const { ctx, page } = await open(path, { width: 1440, height: 900 });
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } window.scrollTo(0, 0); });
  await page.waitForTimeout(400);
  await shot(page, `d-${name}`, true); await ctx.close();
}
for (const [path, name] of [['/', 'home'], ['/contact/', 'contact']]) {
  const { ctx, page } = await open(path, { width: 390, height: 844 }); await shot(page, `m-${name}-first`); await shot(page, `m-${name}`, true); await ctx.close();
}
await browser.close();
console.log(errors.length ? `Console errors:\n${errors.join('\n')}` : 'No console errors');
