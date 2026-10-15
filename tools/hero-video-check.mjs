// Hero video check: plays on desktop, loads after the page, never overlaps the copy; absent on mobile.
//   node tools/hero-video-check.mjs [outDir]
//   node tools/hero-video-check.mjs [outDir] --luma [label]
//     Freezes the video at t = 6 s (source frame 225: the loop starts 1.5 s into the source) at 1440x900 and
//     1920x1080, screenshots the hero and reports luma (Y' = .2126R + .7152G + .0722B, 0-255) of the rendered video
//     region, plus the source-pixel rectangle of the "core" box so the same crop can be measured in the source.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://127.0.0.1:4173';
const args = process.argv.slice(2);
const LUMA = args.includes('--luma');
const pos = args.filter((a) => !a.startsWith('--'));
const OUT = pos[0] || 'qa-artifacts/hero-video'; mkdirSync(OUT, { recursive: true });
const LABEL = pos[1] || '';
// Radial mask (keep in sync with .hero__media in blueprint.css): ellipse RX wide centred at CX; colour stops [radius, opacity].
const MASK = { cx: 0.70, rx: 0.60, stops: [[0.40, 1], [0.60, 0.7], [0.92, 0]] };
// Radius (fraction of RX) where the mask falls to 55% strength.
const R55 = (() => { const s = MASK.stops; for (let i = 1; i < s.length; i++) if (s[i][1] <= 0.55) return s[i - 1][0] + (s[i - 1][1] - 0.55) / (s[i - 1][1] - s[i][1]) * (s[i][0] - s[i - 1][0]); return 1; })();
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--autoplay-policy=no-user-gesture-required'] });
const sizes = LUMA ? [[1440, 900], [1920, 1080], [1536, 730], [1366, 625], [1280, 600]] : [[1920, 1080], [1440, 900], [1536, 730], [1366, 768], [1366, 625], [1280, 600], [1024, 768], [390, 844]];
for (const vp of sizes) {
  const ctx = await browser.newContext({ viewport: { width: vp[0], height: vp[1] } });
  await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: false, version: '2026-10-v1' })); } catch (e) {} });
  const page = await ctx.newPage();
  const log = []; let loadAt = 0;
  page.on('request', (r) => { if (/\/media\//.test(r.url())) log.push({ url: r.url().split('/').pop(), t: Date.now() }); });
  const t0 = Date.now();
  page.on('load', () => { loadAt = Date.now(); });
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.waitForTimeout(3500);
  if (LUMA) { await lumaReport(page, vp); await ctx.close(); continue; }
  const r = await page.evaluate(() => {
    const v = document.querySelector('[data-hero-video]'); const m = document.querySelector('.hero__media');
    const range = document.createRange(); const copy = document.querySelector('.hero__copy');
    // Right edge of any rendered text/button in the copy.
    let right = 0; copy.querySelectorAll('h1 .hero__line, .lead, .kicker, .actions a').forEach((el) => { range.selectNodeContents(el); for (const rc of range.getClientRects()) right = Math.max(right, rc.right); });
    const mb = m.getBoundingClientRect();
    return { display: getComputedStyle(m).display, playing: v && !v.paused && v.readyState > 2, ready: v.classList.contains('is-ready'), src: v.currentSrc.split('/').pop(), textRight: Math.round(right), mediaLeft: Math.round(mb.left), mediaW: Math.round(mb.width), btn: !document.querySelector('[data-hero-video-toggle]').hidden, btnInHero: (() => { const h = document.querySelector('.hero').getBoundingClientRect(), k = document.querySelector('[data-hero-video-toggle]').getBoundingClientRect(); return k.width === 0 || (k.top >= h.top && k.bottom <= h.bottom && k.right <= h.right); })(), btnOnScreen: document.querySelector('[data-hero-video-toggle]').getBoundingClientRect().bottom <= innerHeight, heroBottom: Math.round(document.querySelector('.hero').getBoundingClientRect().bottom) };
  });
  // Left edge of the region where the mask reaches its mid stop (horizontal radius = RX of the media width).
  const solidLeft = r.mediaLeft + r.mediaW * (MASK.cx - MASK.rx * R55);
  console.log(`${vp.join('x')}`, JSON.stringify(r), `| mask ≥55% from x≈${Math.round(solidLeft)} | gap ${Math.round(solidLeft - r.textRight)}px`, '| media requests', log.map((l) => `${l.url}@${l.t - t0}ms(load@${loadAt - t0})`).join(', ') || 'none');
  await page.screenshot({ path: `${OUT}/hero-${vp.join('x')}.png` });
  await ctx.close();
}
await browser.close();

async function lumaReport(page, vp) {
  // Freeze a known frame, give the fade-in time to finish.
  await page.evaluate(async () => {
    const v = document.querySelector('[data-hero-video]');
    for (let i = 0; i < 60 && !v.classList.contains('is-ready'); i++) await new Promise((r) => setTimeout(r, 100));
    v.pause(); v.currentTime = 6;
    await new Promise((r) => v.addEventListener('seeked', r, { once: true }));
  });
  await page.waitForTimeout(2200);
  const box = await page.evaluate(() => {
    const v = document.querySelector('[data-hero-video]'); const b = document.querySelector('.hero__media').getBoundingClientRect();
    // object-fit: cover + object-position x% 50%: rendered video rect.
    const s = Math.max(b.width / v.videoWidth, b.height / v.videoHeight); const w = v.videoWidth * s, h = v.videoHeight * s;
    const px = parseFloat(getComputedStyle(v).objectPosition) / 100;
    return { x: b.left, y: b.top, w: b.width, h: b.height, vx: b.left + (b.width - w) * px, vy: b.top + (b.height - h) / 2, vw: w, vh: h, t: v.currentTime, op: getComputedStyle(v).opacity };
  });
  const shot = await page.screenshot({ path: `${OUT}/hero-${vp.join('x')}${LABEL ? '-' + LABEL : ''}.png` });
  // Core box (fixed so runs stay comparable): centre 68% / 50% of the media box, ±12% of its width, ±18% of its height.
  const core = { x: box.x + box.w * (0.68 - 0.12), y: box.y + box.h * 0.32, w: box.w * 0.24, h: box.h * 0.36 };
  const stats = await page.evaluate(async ({ b64, regions }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const out = {};
    for (const [k, r] of Object.entries(regions)) {
      const d = g.getImageData(Math.round(r.x), Math.round(r.y), Math.round(r.w), Math.round(r.h)).data; const ys = new Uint8Array(d.length / 4); let sum = 0;
      for (let i = 0, j = 0; i < d.length; i += 4, j++) { const y = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; ys[j] = y; sum += y; }
      ys.sort(); out[k] = { mean: +(sum / ys.length).toFixed(1), p99: ys[Math.floor(ys.length * 0.99)], p999: ys[Math.floor(ys.length * 0.999)], max: ys[ys.length - 1] };
    }
    return out;
  }, { b64: shot.toString('base64'), regions: { media: { x: box.x, y: box.y, w: box.w, h: box.h }, core } });
  // Core box as fractions of the video frame, for cropping the same area out of the source.
  const frac = { x: (core.x - box.vx) / box.vw, y: (core.y - box.vy) / box.vh, w: core.w / box.vw, h: core.h / box.vh };
  console.log(vp.join('x'), `t=${box.t.toFixed(2)} opacity=${box.op}`, 'media', JSON.stringify(stats.media), 'core', JSON.stringify(stats.core), 'coreFrac', JSON.stringify(Object.fromEntries(Object.entries(frac).map(([k, v]) => [k, +v.toFixed(4)]))));
}
