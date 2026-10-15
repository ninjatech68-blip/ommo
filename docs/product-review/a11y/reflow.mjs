import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const ROOT = 'C:/Users/Piyush.Sharma/Projects/oco-future-site';
const BASE = 'http://127.0.0.1:4173';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 320, height: 640 }, bypassCSP: true, reducedMotion: 'reduce' });
await ctx.addInitScript(() => localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: 't' })));
const page = await ctx.newPage();
const sm = readFileSync(ROOT + '/dist/sitemap.xml', 'utf8');
const paths = [...sm.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]).concat(['/thanks/']);
const out = [];
for (const p of paths) {
  await page.goto(BASE + p);
  const o = await page.evaluate(() => {
    const w = document.documentElement.scrollWidth - innerWidth;
    const wide = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && e.checkVisibility() && !e.closest('.table-wrap,.smx-wrap,.badges-wrap,[role=region],.visually-hidden,.bp__text,dialog,.mega,.hp,.skip,.bp__draw'); }).slice(0, 4).map((e) => e.tagName + '.' + String(e.className).split(' ')[0] + ' r=' + Math.round(e.getBoundingClientRect().right));
    const scrollers = [...document.querySelectorAll('.table-wrap,.smx-wrap,.badges-wrap,.bp__draw')].filter((e) => e.checkVisibility() && e.scrollWidth > e.clientWidth + 2).map((e) => String(e.className).split(' ')[0]);
    return { w, wide, scrollers };
  });
  const s = document => null;
  await page.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}' });
  await page.waitForTimeout(60);
  const t = await page.evaluate(() => {
    const clip = [];
    for (const e of document.querySelectorAll('body *')) {
      if (!e.checkVisibility() || e.closest('.visually-hidden,.bp__text,svg,.hp,dialog,.mega,.skip')) continue;
      const st = getComputedStyle(e);
      const hid = st.overflowX === 'hidden' || st.overflowY === 'hidden' || st.overflowX === 'clip' || st.overflowY === 'clip' || st.textOverflow === 'ellipsis';
      if (hid && (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2) && e.textContent.trim()) clip.push(e.tagName + '.' + String(e.className).split(' ')[0] + ' sh' + e.scrollHeight + '/ch' + e.clientHeight + ' sw' + e.scrollWidth + '/cw' + e.clientWidth);
      // fixed-height boxes with overflowing text
      if (!hid && st.height !== 'auto' && /px$/.test(st.height) && e.children.length === 0 && e.scrollHeight > e.clientHeight + 4 && e.textContent.trim().length > 3 && st.overflowY === 'visible' && e.clientHeight > 0) clip.push('overflowing-fixed ' + e.tagName + '.' + String(e.className).split(' ')[0]);
    }
    return { doc: document.documentElement.scrollWidth - innerWidth, clip: [...new Set(clip)].slice(0, 6) };
  });
  out.push({ p, ...o, ts: t });
  if (o.w > 0 || o.wide.length || t.doc > 0 || t.clip.length) console.log(p, JSON.stringify(o), 'TS', JSON.stringify(t));
}
writeFileSync(ROOT + '/docs/product-review/a11y/reflow-results.json', JSON.stringify(out, null, 1));
// tab selection styles
const c2 = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p2 = await c2.newPage();
for (const [path, sel] of [['/', '.phase-tabs__tab'], ['/how-we-work/', '.wf__node'], ['/who-we-serve/pharmaceuticals/', '.role-tabs__tab']]) {
  await p2.goto(BASE + path);
  console.log(path, sel, JSON.stringify(await p2.evaluate((sel) => [...document.querySelectorAll(sel)].slice(0, 2).map((t) => { const s = getComputedStyle(t); return { sel: t.getAttribute('aria-selected'), color: s.color, bg: s.backgroundColor, bgi: s.backgroundImage.slice(0, 80), border: s.borderTopColor + ' ' + s.borderTopWidth, shadow: s.boxShadow.slice(0, 60), fw: s.fontWeight, size: Math.round(t.getBoundingClientRect().width) + 'x' + Math.round(t.getBoundingClientRect().height) }; }), sel)));
}
await p2.goto(BASE + '/rfp/');
console.log('rfp raw-url links:', JSON.stringify(await p2.evaluate(() => [...document.querySelectorAll('main a')].filter((a) => /^\//.test(a.textContent.trim())).map((a) => a.closest('tr')?.innerText.replace(/\s+/g, ' ').slice(0, 80)).slice(0, 4))));
await p2.goto(BASE + '/trust/');
console.log('trust source links:', JSON.stringify(await p2.evaluate(() => [...document.querySelectorAll('main a')].filter((a) => a.textContent.trim() === 'source').map((a) => a.parentElement.innerText.slice(0, 120)))));
await b.close();
