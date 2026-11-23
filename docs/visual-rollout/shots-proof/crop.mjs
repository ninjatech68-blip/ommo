// Element close-ups: node docs/visual-rollout/shots-proof/crop.mjs <port>
import { chromium } from 'playwright-core';
const BASE = `http://127.0.0.1:${process.argv[2] || '4391'}`;
const OUT = new URL('.', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const JOBS = [
  ['strategy-chart', '/what-we-do/omnichannel-strategy-orchestration/', '.svc-illus .chart-card'],
  ['lifecycle-chart', '/what-we-do/lifecycle-optimization/', '.svc-illus .chart-card'],
  ['media-chart', '/what-we-do/media-planning-operations/', '.svc-illus .chart-card'],
  ['home-proof', '/', '.home-proof'],
  ['svc-proof', '/what-we-do/omnichannel-activation/', '#proof'],
  ['industry-proof', '/who-we-serve/pharmaceuticals/', '#proof'],
  ['industry-start', '/who-we-serve/pharmaceuticals/', '#services'],
  ['hub-overview', '/case-studies/', '.proof-outcomes__chart'],
  ['case-rls', '/case-studies/restless-legs-syndrome-mature-brand/', '.case-proof'],
  ['ai-tabs', '/ai/', '#tools'],
];
const browser = await chromium.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  for (const [name, path, sel] of JOBS) {
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.querySelectorAll('section.consent').forEach((e) => e.remove()));
    const el = page.locator(sel).first();
    await el.scrollIntoViewIfNeeded();
    await el.screenshot({ path: `${OUT}zoom-${name}--${w}.png` });
  }
  await ctx.close();
}
await browser.close();
console.log('done');
