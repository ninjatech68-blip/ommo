// Fix squad B: screenshots of proof, chart and colour fixes at 1440 and 390 px, reduced motion.
// Usage: node docs/visual-rollout/shoot-fix-b.mjs [base-url]   (default http://127.0.0.1:4196)
// Writes full pages (home is cropped below the hero) plus a crop of each chart area to shots-fix-b/.
import { chromium } from 'playwright-core';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
const BASE = process.argv[2] || 'http://127.0.0.1:4196';
const OUT = path.resolve(import.meta.dirname, 'shots-fix-b');
mkdirSync(OUT, { recursive: true });
const PAGES = [
  ['home', '/'],
  ['case-hub', '/case-studies/'],
  ['case-respiratory', '/case-studies/white-space-npp-mature-respiratory/'],
  ['case-urology', '/case-studies/urology-whitespace-primary-care/'],
  ['case-multiple-sclerosis', '/case-studies/multiple-sclerosis-launch-whitespace/'],
  ['case-pain-relief', '/case-studies/pain-relief-portfolio-market-share/'],
  ['case-restless-legs', '/case-studies/restless-legs-syndrome-mature-brand/'],
  ['case-vendor-transition', '/case-studies/mid-year-vendor-transition/'],
  ['svc-strategy', '/what-we-do/omnichannel-strategy-orchestration/'],
];
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const errors = [];
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', deviceScaleFactor: 1 });
  for (const [name, url] of PAGES) {
    if (only && !only.includes(name)) continue;
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`${w} ${name}: ${e.message}`));
    await page.goto(BASE + url, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => { document.querySelectorAll('.consent, [data-consent]').forEach((n) => n.remove()); });
    const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    if (sw[0] > sw[1]) errors.push(`${w} ${name}: horizontal scroll ${sw[0]} > ${sw[1]}`);
    const full = await page.evaluate(() => document.documentElement.scrollHeight);
    const top = name === 'home' ? await page.evaluate(() => document.querySelector('.hero').getBoundingClientRect().bottom + scrollY) : 0;
    await page.screenshot({ path: `${OUT}/${name}--${w}.png`, fullPage: true, clip: { x: 0, y: top, width: w, height: Math.min(full - top, 16000) } });
    const area = await page.$('.home-proof, .case-proof__grid, .proof-outcomes__chart, .svc-illus');
    if (area) { await area.scrollIntoViewIfNeeded(); await area.screenshot({ path: `${OUT}/${name}--${w}--chart.png` }); }
    await page.close();
  }
  await ctx.close();
}
await browser.close();
console.log(errors.length ? errors.join('\n') : 'ok, no page errors, no horizontal scroll');
