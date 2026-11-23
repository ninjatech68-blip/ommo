// Review-only screenshot + inventory pass over the local site. Writes to docs/visual-review/ours/.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
const BASE = 'http://127.0.0.1:4173';
const OUT = path.resolve(import.meta.dirname, '../ours');
const PAGES = [
  ['home', '/'],
  ['wwd', '/what-we-do/'],
  ['svc-campaign-operations', '/what-we-do/campaign-operations/'],
  ['svc-strategy-orchestration', '/what-we-do/omnichannel-strategy-orchestration/'],
  ['svc-activation', '/what-we-do/omnichannel-activation/'],
  ['svc-media', '/what-we-do/media-planning-operations/'],
  ['svc-marketing-operations', '/what-we-do/marketing-operations/'],
  ['svc-lifecycle', '/what-we-do/lifecycle-optimization/'],
  ['svc-ai-search', '/what-we-do/ai-search-optimization/'],
  ['how-we-work', '/how-we-work/'],
  ['eventops', '/eventops/'],
  ['ai', '/ai/'],
  ['who-we-serve', '/who-we-serve/'],
  ['industry-pharma', '/who-we-serve/pharmaceuticals/'],
  ['case-studies', '/case-studies/'],
  ['case-cardio', '/case-studies/cardiovascular-digital-first-transition/'],
  ['about', '/about/'],
  ['trust', '/trust/'],
];
const VPS = [['d', 1440, 900], ['m', 390, 844]];
const only = process.argv[2];
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const inv = {};
for (const [vp, w, h] of VPS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  for (const [name, url] of PAGES) {
    if (only && name !== only) continue;
    const page = await ctx.newPage();
    await page.goto(BASE + url, { waitUntil: 'networkidle' });
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += Math.round(h * 0.6)) { await page.evaluate((yy) => window.scrollTo(0, yy), y); await page.waitForTimeout(250); }
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(1200);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}/${name}--${vp}--full.png`, fullPage: true });
    const data = await page.evaluate(() => {
      const main = document.querySelector('main') || document.body;
      const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
      const q = (s) => [...main.querySelectorAll(s)].filter(vis);
      const bigSvgs = q('svg').filter((s) => !s.classList.contains('icon') && s.getBoundingClientRect().width > 160);
      let bgImg = 0, grad = 0;
      for (const el of main.querySelectorAll('*')) { const b = getComputedStyle(el).backgroundImage; if (b && b !== 'none') { if (b.includes('gradient')) grad++; if (b.includes('url(')) bgImg++; } }
      const words = (main.innerText || '').split(/\s+/).filter(Boolean).length;
      return {
        height: document.documentElement.scrollHeight,
        words,
        sections: q('section').length,
        bpFigures: q('figure.bp').length,
        bpDrawVisible: q('.bp__draw svg').length,
        bigSvgs: bigSvgs.map((s) => ((s.getAttribute('class') || '') + '|' + (s.parentElement.className || '')).slice(0, 60) + ' ' + Math.round(s.getBoundingClientRect().width) + 'x' + Math.round(s.getBoundingClientRect().height)),
        icons: q('svg.icon').length,
        imgs: q('img').map((i) => (i.currentSrc || i.src).split('/').pop().slice(0, 40)),
        videos: q('video').length,
        imgSlots: q('.img-slot').length,
        stats: q('.stat').length,
        cards: q('.card').length,
        canvas: q('canvas').length,
        bgUrlEls: bgImg, gradientEls: grad,
        h1: (main.querySelector('h1') || {}).innerText,
      };
    });
    inv[`${name}--${vp}`] = data;
    const els = await page.$$('main figure.bp, main svg:not(.icon)');
    let k = 0;
    for (const el of els) {
      const box = await el.boundingBox();
      if (!box || box.width < 160 || box.height < 60) continue;
      const isFig = await el.evaluate((e) => e.tagName === 'FIGURE');
      const inFig = await el.evaluate((e) => !!e.closest('figure.bp') && e.tagName !== 'FIGURE');
      if (inFig) continue;
      k++;
      await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(1500);
      await el.screenshot({ path: `${OUT}/${name}--${vp}--${isFig ? 'fig' : 'svg'}${k}.png` });
    }
    console.log(name, vp, JSON.stringify(data).slice(0, 400));
    await page.close();
  }
  await ctx.close();
}
fs.writeFileSync(`${OUT}/inventory${only ? '-' + only : ''}.json`, JSON.stringify(inv, null, 2));
await browser.close();
