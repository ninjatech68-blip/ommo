// Squad A: first-screen captures of inner heroes. node folds.mjs <base-url> <outDir> <tag> [width=1440]
import { chromium } from 'playwright-core';
const [BASE, OUT, TAG, W = '1440'] = process.argv.slice(2);
const PAGES = { service: '/what-we-do/campaign-operations/', case: '/case-studies/oncology-co-commercialized-launch/', ai: '/ai/', eventops: '/eventops/', industry: '/who-we-serve/pharmaceuticals/', cases: '/case-studies/', trust: '/trust/' };
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const [k, p] of Object.entries(PAGES)) {
  const ctx = await browser.newContext({ viewport: { width: +W, height: +W > 500 ? 900 : 844 } });
  const page = await ctx.newPage();
  await page.goto(BASE + p, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400);
  const hero = await page.evaluate(() => { const h = document.querySelector('.phero'); return h ? Math.round(h.getBoundingClientRect().height) : 0; });
  await page.screenshot({ path: `${OUT}/${TAG}-hero-${k}-${W}.png` });
  console.log(k, 'hero height', hero);
  await ctx.close();
}
await browser.close();
