// Type census: distinct computed font sizes (px) and heading families on visible text, per page and width.
//   BASE=http://127.0.0.1:4641 node docs/audit-2026-10/scripts/s4-type-census.mjs
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://127.0.0.1:4641';
const PAGES = ['/', '/what-we-do/', '/what-we-do/campaign-operations/', '/how-we-work/', '/case-studies/', '/case-studies/oncology-co-commercialized-launch/', '/about/', '/trust/', '/rfp/', '/contact/'];
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const all = {};
for (const [w, h] of [[1366, 768], [390, 844]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(() => localStorage.setItem('oco-consent', JSON.stringify({ analytics: 'denied', version: 'x', at: new Date().toISOString() })));
  const p = await ctx.newPage();
  const per = [];
  for (const path of PAGES) {
    await p.goto(BASE + path, { waitUntil: 'load' });
    const r = await p.evaluate(() => {
      const sizes = {}, fams = {};
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = walker.nextNode());) {
        if (!n.textContent.trim()) continue;
        const el = n.parentElement; if (!el || el.closest('[hidden], .visually-hidden, script, style, svg, dialog:not([open]), [data-consent]')) continue;
        const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
        const px = Math.round(parseFloat(cs.fontSize) * 2) / 2; sizes[px] = (sizes[px] || 0) + 1;
        const hd = el.closest('h1,h2,h3,h4'); if (hd) { const f = getComputedStyle(hd).fontFamily.split(',')[0].replace(/"/g, ''); fams[f] = (fams[f] || 0) + 1; }
      }
      return { sizes, fams };
    });
    per.push(`${path} ${Object.keys(r.sizes).length} sizes; heading families ${Object.keys(r.fams).join('+')}`);
    for (const [k, v] of Object.entries(r.sizes)) (all[w] ||= {})[k] = (all[w][k] || 0) + v;
  }
  console.log(`\n${w}px\n  ` + per.join('\n  '));
  console.log('  all sizes:', Object.entries(all[w]).sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}(${v})`).join(' '));
  await ctx.close();
}
await b.close();
