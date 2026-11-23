// Pixel contrast of rollout labels: SVG text in kit drawings and charts, gradient numerals and proof/chart text.
// Background = full-page screenshot with the measured text hidden; foreground = computed fill/colour (gradient: both stops).
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const BASE = 'http://127.0.0.1:4190';
const PAGES = (process.env.PAGES || '/,/what-we-do/campaign-operations/,/what-we-do/marketing-operations/,/what-we-do/omnichannel-strategy-orchestration/,/what-we-do/omnichannel-activation/,/what-we-do/media-planning-operations/,/what-we-do/lifecycle-optimization/,/ai/,/eventops/,/case-studies/,/case-studies/urology-whitespace-primary-care/,/case-studies/restless-legs-syndrome-mature-brand/,/case-studies/segment-led-hcp-journeys/,/who-we-serve/pharmaceuticals/,/how-we-work/').split(',');
const SVGSEL = '.k-svg text, svg.chart text';
const HTMLSEL = '.g-num, .case-tile__value, .stat__value, .proof__stats dd, .proof__label, .proof__unit, .proof__src, .chart-badge, .bars__lab span, .bars__lab strong, .bars__axis span, .proof__chips li, .chart-card figcaption, .bp__cap span';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--explicitly-allowed-ports=4190'] });
const all = [];
for (const w of [1440, 390]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', bypassCSP: true });
  const page = await ctx.newPage();
  for (const p of PAGES) {
    await page.goto(BASE + p, { waitUntil: 'load', timeout: 30000 });
    await page.addStyleTag({ content: 'header, .site-header, [class*="sticky"], .consent, #consent { position: static !important; } *{transition:none!important;animation:none!important}' });
    await page.waitForTimeout(400);
    const els = await page.evaluate(({ SVGSEL, HTMLSEL }) => {
      const vis = (el) => { const b = el.getBoundingClientRect(); if (b.width < 1 || b.height < 1) return false; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; } return true; };
      const out = [];
      let i = 0;
      for (const el of document.querySelectorAll(SVGSEL + ',' + HTMLSEL)) {
        if (!vis(el) || !el.textContent.trim()) continue;
        const cs = getComputedStyle(el); const b = el.getBoundingClientRect();
        const isSvg = el instanceof SVGElement;
        let fg = isSvg ? (el.getAttribute('fill') && el.getAttribute('fill').startsWith('url') ? el.getAttribute('fill') : cs.fill) : (cs.color === 'rgba(0, 0, 0, 0)' && cs.backgroundImage !== 'none' ? cs.backgroundImage : cs.color);
        const fs = isSvg ? parseFloat(cs.fontSize) * Math.hypot(el.getScreenCTM().a, el.getScreenCTM().b) : parseFloat(cs.fontSize);
        el.setAttribute('data-cx', i);
        out.push({ i: i++, sel: (isSvg ? 'svg:' : '') + (el.getAttribute('class') || el.tagName), txt: el.textContent.trim().slice(0, 40), fg, fs: +fs.toFixed(1), fw: cs.fontWeight, x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height });
      }
      return out;
    }, { SVGSEL, HTMLSEL });
    await page.addStyleTag({ content: '[data-cx]{visibility:hidden!important}' });
    await page.waitForTimeout(150);
    const png = (await page.screenshot({ fullPage: true })).toString('base64');
    const res = await page.evaluate(async ({ png, els }) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const lum = ([r, gg, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(gg) + 0.0722 * f(b); };
      const cr = (a, b) => { const A = lum(a), B = lum(b); return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05); };
      const parse = (s) => (s.match(/rgba?\(([^)]+)\)/g) || []).map((m) => m.replace(/rgba?\(|\)/g, '').split(',').map(Number).slice(0, 3));
      const grads = { dg: [[0, 119, 176], [197, 0, 124]], sg: [[0, 192, 243], [237, 6, 119]] };
      return els.map((e) => {
        let fgs = e.fg.startsWith('url') ? (e.fg.includes('-sg') ? grads.sg : e.fg.includes('-dg') ? grads.dg : [[0, 0, 0]]) : parse(e.fg);
        if (!fgs.length) fgs = [[0, 0, 0]];
        const x0 = Math.max(0, Math.round(e.x)), y0 = Math.max(0, Math.round(e.y)), ww = Math.max(1, Math.round(e.w)), hh = Math.max(1, Math.round(e.h));
        if (x0 + ww > c.width || y0 + hh > c.height) return { ...e, err: 'oob' };
        const d = g.getImageData(x0, y0, ww, hh).data; const crs = [];
        for (let k = 0; k < d.length; k += 4 * 3) { const px = [d[k], d[k + 1], d[k + 2]]; crs.push(Math.min(...fgs.map((f) => cr(f, px)))); }
        crs.sort((a, b) => a - b);
        return { ...e, min: +crs[0].toFixed(2), p10: +crs[Math.floor(crs.length * 0.1)].toFixed(2), med: +crs[Math.floor(crs.length / 2)].toFixed(2) };
      });
    }, { png, els });
    for (const r of res) all.push({ p, w, ...r });
    const large = (r) => r.fs >= 24 || (r.fs >= 18.66 && +r.fw >= 700);
    const fails = res.filter((r) => r.med && r.med < (large(r) ? 3 : 4.5));
    console.log(w, p, 'measured', res.length, 'below AA (median px):', fails.length, fails.slice(0, 8).map((f) => `${f.sel}"${f.txt}" ${f.med}/${f.p10} fs${f.fs}`).join(' | '));
  }
  await ctx.close();
}
writeFileSync('docs/council-2026-11/scripts/out/contrast.json', JSON.stringify(all, null, 1));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
