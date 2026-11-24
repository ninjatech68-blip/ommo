// Pare-back squad P: page screenshots at 1440 and 390 (reduced motion), full page; home is shot below the hero.
// Usage: node docs/visual-rollout/shoot-pare-p.mjs <base-url>   e.g. http://127.0.0.1:4197
import { chromium } from 'playwright-core';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
const BASE = process.argv[2] || 'http://127.0.0.1:4197';
const OUT = path.resolve(import.meta.dirname, 'shots-pare-p');
mkdirSync(OUT, { recursive: true });
const PAGES = [
  ['home', '/'], ['svc-campaign-operations', '/what-we-do/campaign-operations/'], ['svc-marketing-operations', '/what-we-do/marketing-operations/'],
  ['svc-strategy', '/what-we-do/omnichannel-strategy-orchestration/'], ['svc-activation', '/what-we-do/omnichannel-activation/'],
  ['svc-media', '/what-we-do/media-planning-operations/'], ['svc-lifecycle', '/what-we-do/lifecycle-optimization/'],
  ['svc-ai-search', '/what-we-do/ai-search-optimization/'], ['industry-pharma', '/who-we-serve/pharmaceuticals/'],
  ['case-hub', '/case-studies/'], ['case-urology', '/case-studies/urology-whitespace-primary-care/'], ['case-eu-channel', '/case-studies/eu-channel-mix-optimization/'],
];
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const notes = [];
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', deviceScaleFactor: 1, bypassCSP: true });
  for (const [name, url] of PAGES) {
    if (only && !only.includes(name)) continue;
    const page = await ctx.newPage();
    page.on('pageerror', (e) => notes.push(`${w} ${name}: ${e.message}`));
    await page.goto(BASE + url, { waitUntil: 'load', timeout: 20000 });
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: '.hdr, .consent, .cookie, [data-consent], .review-bar { visibility: hidden !important; }' });
    const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    if (sw[0] > sw[1]) notes.push(`${w} ${name}: horizontal scroll ${sw[0]} > ${sw[1]}`);
    if (name === 'home') {
      // below the hero, skipping the scroll-driven offer track: the bands after the offer panels
      const y = await page.evaluate(() => Math.round(document.querySelector('#diff-h, #run-h').closest('section').getBoundingClientRect().top + scrollY));
      const H = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.screenshot({ path: `${OUT}/${name}-${w}.png`, fullPage: true, clip: { x: 0, y, width: w, height: Math.min(H - y, 9000) } });
    } else {
      await page.screenshot({ path: `${OUT}/${name}-${w}.png`, fullPage: true });
    }
    await page.close();
  }
  await ctx.close();
}
await browser.close();
console.log(notes.join('\n') || 'ok');
