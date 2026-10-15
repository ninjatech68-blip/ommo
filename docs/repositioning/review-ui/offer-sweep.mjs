// Sweep the scroll-driven offer section and report anything that leaves the screen.
//   node docs/repositioning/review-ui/offer-sweep.mjs [outDir]
import { chromium } from 'playwright-core';
const out = process.argv[2] || '.';
const BASE = process.env.BASE || 'http://127.0.0.1:4173';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const VPS = [[1024, 768], [1280, 720], [1280, 800], [1366, 768], [1440, 900], [1536, 864], [1920, 1080], [1280, 1024]];
let bad = 0;
for (const path of ['/what-we-do/', '/']) for (const [w, h] of VPS) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: 'x' })); } catch (e) {} });
  const p = await ctx.newPage();
  await p.goto(BASE + path, { waitUntil: 'networkidle' });
  const mode = await p.$eval('[data-offer]', (e) => e.getAttribute('data-offer-mode'));
  if (mode !== 'scroll') { console.log(path, w + 'x' + h, 'mode', mode); await ctx.close(); continue; }
  const g = await p.evaluate(() => { const t = document.querySelector('[data-offer-track]'); return { top: t.getBoundingClientRect().top + scrollY, h: t.offsetHeight }; });
  const issues = [];
  for (let y = g.top - h; y < g.top + g.h; y += 37) {
    await p.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), Math.max(0, Math.round(y)));
    await p.waitForTimeout(260);
    const r = await p.evaluate(() => {
      const row = document.querySelector('[data-offer]'), frame = document.querySelector('.offer__frame'), hdr = document.querySelector('.hdr');
      const rr = row.getBoundingClientRect(), fr = frame.getBoundingClientRect(), hb = hdr.getBoundingClientRect().bottom;
      const items = [...row.querySelectorAll('.offer__item')].map((i) => i.getBoundingClientRect());
      const pinned = fr.top <= hb + 40 && fr.bottom >= 0;   // frame is in its sticky phase
      return {
        pinned, frameTop: Math.round(fr.top), frameBottom: Math.round(fr.bottom), hdr: Math.round(hb), vh: innerHeight, vw: document.documentElement.clientWidth,
        rowRight: Math.round(rr.right), rowW: Math.round(rr.width),
        itemsRight: Math.round(Math.max(...items.map((i) => i.right))), itemsLeft: Math.round(Math.min(...items.map((i) => i.left))),
        sumW: Math.round(items.reduce((a, i) => a + i.width, 0)), widths: items.map((i) => Math.round(i.width)).join('/'),
        open: [...row.querySelectorAll('.offer__item.is-open')].map((i) => i.id).join(','),
        docW: document.documentElement.scrollWidth,
      };
    });
    const msg = [];
    if (r.itemsRight > r.rowRight + 1) msg.push(`items overflow row right by ${r.itemsRight - r.rowRight}px`);
    if (r.itemsRight > r.vw) msg.push(`items past viewport right (${r.itemsRight} > ${r.vw})`);
    if (r.docW > r.vw + 1) msg.push(`page scrolls sideways (${r.docW})`);
    if (r.pinned && r.frameTop >= r.hdr - 2 && r.frameBottom > r.vh + 1) msg.push(`pinned frame runs below screen by ${r.frameBottom - r.vh}px`);
    if (r.pinned && r.frameTop < r.hdr - 2 && r.frameBottom > 0 && y < g.top + g.h - h) msg.push(`frame under header by ${r.hdr - r.frameTop}px`);
    if (msg.length) issues.push(`y=${Math.round(y - g.top)} [${r.widths}] open=${r.open}: ${msg.join('; ')}`);
  }
  bad += issues.length;
  console.log(path, `${w}x${h}`, issues.length ? `${issues.length} issue frames` : 'clean');
  issues.slice(0, 4).forEach((i) => console.log('   ', i));
  await ctx.close();
}
console.log('total issue frames', bad);
await b.close();
