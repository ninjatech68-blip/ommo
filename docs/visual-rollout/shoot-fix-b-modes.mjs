// Fix squad B: charts in forced colours (dark theme) and in print media.
// Usage: node docs/visual-rollout/shoot-fix-b-modes.mjs [base-url]   (default http://127.0.0.1:4196)
import { chromium } from 'playwright-core';
import path from 'node:path';
const BASE = process.argv[2] || 'http://127.0.0.1:4196';
const OUT = path.resolve(import.meta.dirname, 'shots-fix-b');
const PAGES = [
  ['svc-strategy', '/what-we-do/omnichannel-strategy-orchestration/', '.svc-illus .chart-card'],
  ['svc-lifecycle', '/what-we-do/lifecycle-optimization/', '.svc-illus .chart-card'],
  ['case-respiratory', '/case-studies/white-space-npp-mature-respiratory/', '.case-proof__grid'],
  ['case-restless-legs', '/case-studies/restless-legs-syndrome-mature-brand/', '.case-proof__grid'],
  ['case-hub', '/case-studies/', '.proof-outcomes__chart'],
];
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const page = await ctx.newPage();
const problems = [];
for (const [name, url, sel] of PAGES) {
  await page.goto(BASE + url, { waitUntil: 'load' });
  await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' });
  const el = await page.$(sel);
  if (!el) { problems.push(`${name}: ${sel} missing`); continue; }
  await el.scrollIntoViewIfNeeded();
  await el.screenshot({ path: `${OUT}/${name}--forced-dark.png` });
  await page.emulateMedia({ forcedColors: 'none', colorScheme: 'light', media: 'print' });
  const vis = await page.$eval(sel, (n) => {
    const svg = n.querySelector('svg.chart--d, .bars, .range, .out-tiles');
    const r = svg?.getBoundingClientRect();
    const num = n.querySelector('.g-num');
    return { h: r ? r.height : 0, numColor: num ? getComputedStyle(num).color : null };
  });
  if (!vis.h) problems.push(`${name}: chart has no height in print`);
  if (vis.numColor === 'rgba(0, 0, 0, 0)') problems.push(`${name}: numeral transparent in print`);
  await el.screenshot({ path: `${OUT}/${name}--print.png` });
  await page.emulateMedia({ media: 'screen' });
}
await browser.close();
console.log(problems.length ? problems.join('\n') : 'ok: charts visible in print and forced colours');
