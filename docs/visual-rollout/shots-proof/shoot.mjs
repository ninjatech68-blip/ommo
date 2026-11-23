// Proof squad screenshots: node docs/visual-rollout/shots-proof/shoot.mjs <port> [filter]
// Full-page shots of each page at 1440 and 390 (plus reduced motion), the home page from below the hero.
import { chromium } from 'playwright-core';
const port = process.argv[2] || '4391';
const filter = process.argv[3] || '';
const BASE = `http://127.0.0.1:${port}`;
const OUT = new URL('.', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const PAGES = [
  ['home', '/'],
  ['svc-campaign-operations', '/what-we-do/campaign-operations/'],
  ['svc-strategy', '/what-we-do/omnichannel-strategy-orchestration/'],
  ['svc-activation', '/what-we-do/omnichannel-activation/'],
  ['svc-media', '/what-we-do/media-planning-operations/'],
  ['svc-marketing-operations', '/what-we-do/marketing-operations/'],
  ['svc-lifecycle', '/what-we-do/lifecycle-optimization/'],
  ['svc-ai-search', '/what-we-do/ai-search-optimization/'],
  ['svc-eventops', '/eventops/'],
  ['industry-pharma', '/who-we-serve/pharmaceuticals/'],
  ['case-hub', '/case-studies/'],
  ['case-multiple-sclerosis', '/case-studies/multiple-sclerosis-launch-whitespace/'],
  ['case-restless-legs', '/case-studies/restless-legs-syndrome-mature-brand/'],
  ['case-type-2-diabetes', '/case-studies/type-2-diabetes-nbrx-whitespace/'],
].filter(([n]) => n.includes(filter));
const browser = await chromium.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const sizes = [['1440', 1440, 900, 'no-preference'], ['390', 390, 844, 'no-preference'], ['rm-390', 390, 844, 'reduce']];
for (const [tag, w, h, rm] of sizes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: rm, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  for (const [name, path] of PAGES) {
    if (tag === 'rm-390' && !/home|case-multiple|svc-media/.test(name)) continue;
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.querySelectorAll('section.consent').forEach((e) => e.remove()));
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } window.scrollTo(0, 0); });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (over > 0) console.log(`OVERFLOW ${name} ${tag}: ${over}px`);
    const clip = name === 'home' ? await page.evaluate(() => { const hero = document.querySelector('.hero'); return hero ? hero.getBoundingClientRect().bottom + window.scrollY : 0; }) : 0;
    const full = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.screenshot({ path: `${OUT}${name}--${tag}.png`, fullPage: true, clip: clip ? { x: 0, y: clip, width: w, height: full - clip } : undefined });
  }
  await ctx.close();
}
await browser.close();
console.log('done');
