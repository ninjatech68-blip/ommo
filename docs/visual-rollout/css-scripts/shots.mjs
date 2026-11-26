// CSS consolidation (Nov 2026): full-page screenshots of five page types at 1440 and 390 (reduced motion, settled).
//   node shots.mjs <base> <label>            -> docs/visual-rollout/shots-css/<label>-<page>-<width>.png
//   node shots.mjs --compare <labelA> <labelB>   pixel-compares the two sets (in the browser, no dependencies)
import { chromium } from 'playwright-core';
import { readFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '../shots-css');
mkdirSync(OUT, { recursive: true });
const PAGES = { home: '/', service: '/what-we-do/campaign-operations/', 'how-we-work': '/how-we-work/', case: '/case-studies/oncology-co-commercialized-launch/', contact: '/contact/' };
const browser = await chromium.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const args = process.argv.slice(2);
if (args[0] === '--compare') {
  const [, a, b] = args; let bad = 0;
  const page = await (await browser.newContext()).newPage();
  for (const name of Object.keys(PAGES)) for (const w of [1440, 390]) {
    const f = (l) => 'data:image/png;base64,' + readFileSync(join(OUT, `${l}-${name}-${w}.png`)).toString('base64');
    const r = await page.evaluate(async ([x, y]) => {
      const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });
      const [ia, ib] = await Promise.all([load(x), load(y)]);
      if (ia.width !== ib.width || ia.height !== ib.height) return `size ${ia.width}x${ia.height} vs ${ib.width}x${ib.height}`;
      const px = (img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
      const da = px(ia), db = px(ib); let n = 0; for (let i = 0; i < da.length; i += 4) if (da[i] !== db[i] || da[i + 1] !== db[i + 1] || da[i + 2] !== db[i + 2]) n++;
      return n ? `${n} pixels differ` : 'identical';
    }, [f(a), f(b)]);
    if (r !== 'identical') bad++;
    console.log(`${name} ${w}: ${r}`);
  }
  console.log(`shots: ${bad} of ${Object.keys(PAGES).length * 2} differ`);
} else {
  const [base, label] = args;
  for (const [name, path] of Object.entries(PAGES)) for (const [w, h] of [[1440, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(base + path, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
    await page.screenshot({ path: join(OUT, `${label}-${name}-${w}.png`), fullPage: true, animations: 'disabled' });
    await ctx.close();
  }
  console.log(`shots: ${label} written to ${OUT}`);
}
await browser.close();
