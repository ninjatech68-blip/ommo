// Elements that overflow their own container (or the viewport) at phone widths.
//   BASE=http://127.0.0.1:4642 node docs/audit-2026-10/scripts/s4-overflow.mjs
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://127.0.0.1:4642';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
let total = 0;
for (const w of [320, 390]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 } });
  const p = await ctx.newPage();
  for (const path of ['/about/', '/trust/', '/case-studies/', '/rfp/', '/', '/contact/', '/how-we-work/']) {
    await p.goto(BASE + path, { waitUntil: 'load' });
    const r = await p.evaluate(() => {
      const W = document.documentElement.clientWidth, out = [];
      const scroller = (e) => { for (let a = e.parentElement; a; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return a; } return null; };
      document.querySelectorAll('main *, footer *').forEach((e) => {
        const x = e.getBoundingClientRect(); if (!x.width || e.closest('[hidden], .visually-hidden, svg')) return;
        const sc = scroller(e); if (sc && sc !== document.body && sc !== document.documentElement) return;   // inside a scroll/clip region
        const par = e.parentElement.getBoundingClientRect();
        if (x.right > W + 1 || x.left < -1) out.push(`${e.tagName.toLowerCase()}.${[...e.classList].slice(0, 2).join('.')} viewport ${Math.round(x.left)}..${Math.round(x.right)}`);
        else if (getComputedStyle(e.parentElement).display !== 'inline' && x.right > par.right + 2 && par.width > 0) out.push(`${e.tagName.toLowerCase()}.${[...e.classList].slice(0, 2).join('.')} parent+${Math.round(x.right - par.right)}`);
      });
      return { sw: document.documentElement.scrollWidth, W, out: [...new Set(out)].slice(0, 6) };
    });
    total += r.out.length + (r.sw > r.W ? 1 : 0);
    if (r.out.length || r.sw > r.W) console.log(w, path, `scrollWidth ${r.sw}/${r.W}`, r.out.join(' | '));
  }
  await ctx.close();
}
await b.close();
console.log(`overflowing elements: ${total}`);
