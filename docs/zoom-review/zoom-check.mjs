// Re-check at 100%-zoom laptop viewports: motion on, frames fit the screen, nothing clipped.
//   BASE=http://127.0.0.1:4190 node docs/zoom-review/zoom-check.mjs [outDir]
import { chromium } from 'playwright-core';
const out = process.argv[2] || 'docs/zoom-review';
const BASE = process.env.BASE || 'http://127.0.0.1:4173';
const VPS = [[1280, 560], [1280, 600], [1366, 625], [1536, 730], [1440, 760], [1920, 950], [1920, 912]];
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--autoplay-policy=no-user-gesture-required'] });
let fails = 0;
for (const [w, h] of VPS) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: 'x' })); } catch (e) {} });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
  // Hero: its own height fits the space below the header (the review bar above it is review-only).
  const hero = await p.evaluate(() => { const he = document.querySelector('.hero').getBoundingClientRect(); const hd = document.querySelector('.hdr').getBoundingClientRect(); const btn = document.querySelector('.hero__vbtn'); const b = btn && !btn.hidden ? btn.getBoundingClientRect().bottom - he.top : 0; return { heroH: Math.round(he.height), avail: Math.round(innerHeight - hd.height), btnInHero: Math.round(b) }; });
  // Offer panels: scroll mode, and the open group's cards fully visible inside the pinned frame at each hold.
  const offer = await p.evaluate(() => document.querySelector('[data-offer]').getAttribute('data-offer-mode'));
  let offerClip = [];
  if (offer === 'scroll') {
    const g = await p.evaluate(() => { const t = document.querySelector('[data-offer-track]'); const fr = t.querySelector('.offer__frame').offsetHeight; return { base: t.getBoundingClientRect().top + scrollY - (parseFloat(t.style.getPropertyValue('--offer-top')) || 0), step: (t.offsetHeight - fr) / 4 }; });
    for (let i = 0; i < 4; i++) {
      await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.round(g.base + (i + 0.2) * g.step)); await p.waitForTimeout(450);
      const c = await p.evaluate(() => { const it = document.querySelector('.offer__item.is-open'); const ir = it.getBoundingClientRect(); const cards = [...it.querySelectorAll('.offer-card')].map((x) => x.getBoundingClientRect()); const fr = document.querySelector('.offer__frame').getBoundingClientRect(); return { cut: cards.some((x) => x.bottom > ir.bottom + 1 || x.right > ir.right + 1), offscreen: fr.bottom > innerHeight + 1 }; });
      if (c.cut || c.offscreen) offerClip.push(`g${i + 1}${c.cut ? ' cards cut' : ''}${c.offscreen ? ' frame below screen' : ''}`);
    }
    await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.round(g.base + 1.6 * g.step)); await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/after-${w}x${h}-offer.png` });
  }
  // How we work: drawing animates and the pinned frame fits below the header.
  await p.goto(BASE + '/how-we-work/', { waitUntil: 'networkidle' }); await p.waitForTimeout(600);
  const xpTop = await p.evaluate(() => document.querySelector('.xp__pin').getBoundingClientRect().top + scrollY);
  await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.round(xpTop + 500)); await p.waitForTimeout(900);
  const xp = await p.evaluate(() => { const x = document.querySelector('[data-xp]'); const pin = document.querySelector('.xp__pin').getBoundingClientRect(); const hd = document.querySelector('.hdr').getBoundingClientRect(); const svg = document.querySelector('.xp-svg').getBoundingClientRect(); return { animated: x.classList.contains('is-animated'), pinTop: Math.round(pin.top), pinBottom: Math.round(pin.bottom), hdr: Math.round(hd.bottom), svgH: Math.round(svg.height), vh: innerHeight }; });
  await p.screenshot({ path: `${out}/after-${w}x${h}-how.png` });
  const f = [];
  if (hero.heroH > hero.avail + 1) f.push(`hero ${hero.heroH}px > ${hero.avail}px available`);
  if (hero.btnInHero > hero.heroH + 1) f.push('pause button outside hero');
  if (offer !== 'scroll') f.push(`offer mode ${offer}`);
  if (offerClip.length) f.push(`offer: ${offerClip.join(', ')}`);
  if (!xp.animated) f.push('drawing not animated');
  if (xp.animated && (xp.pinBottom > xp.vh + 1 || xp.pinTop < xp.hdr - 1)) f.push(`drawing frame ${xp.pinTop}-${xp.pinBottom} outside ${xp.hdr}-${xp.vh}`);
  if (errs.length) f.push(`errors: ${errs.join(' | ')}`);
  fails += f.length;
  console.log(`${w}x${h}`, f.length ? 'FAIL ' + f.join('; ') : `ok (hero ${hero.heroH}/${hero.avail}, drawing ${xp.svgH}px tall)`);
  await ctx.close();
}
console.log('failures', fails);
await b.close();
