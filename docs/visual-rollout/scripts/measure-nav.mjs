// Measures the header row: each part's box, and whether anything overflows the container.
import { chromium } from 'playwright-core';
const BASE = process.argv[2] || 'http://127.0.0.1:4195';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const w of [1440, 1366, 1280, 1120, 1024, 390, 360]) {
  const p = await b.newPage({ viewport: { width: w, height: 800 } });
  await p.goto(BASE + (process.argv[3] || '/what-we-do/campaign-operations/'));
  await p.evaluate(() => document.fonts.ready);
  const r = await p.evaluate(() => {
    const q = (s) => { const e = document.querySelector(s); if (!e || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.top + r.height / 2), Math.round(r.height)]; };
    return { inner: q('.hdr__inner'), lock: q('.brand-lockup'), logo: q('.brand__logo'), endorse: q('.brand__endorse'), nav: q('.nav'), list: q('.nav__list'), first: q('.nav__btn'), cta: q('.hdr .btn--primary'), menu: q('.menu-btn'), hdrH: document.querySelector('.hdr').getBoundingClientRect().height, sw: document.documentElement.scrollWidth };
  });
  console.log(w, JSON.stringify(r));
  await p.close();
}
await b.close();
