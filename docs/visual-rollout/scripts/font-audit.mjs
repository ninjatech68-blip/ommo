// Font audit: every element that renders its own text (a direct non-empty text node), on every page,
// plus the open mega menus and the mobile drawer. Lists elements at weight >= 700 or with a non-Outfit family.
// Usage: node docs/visual-rollout/scripts/font-audit.mjs http://127.0.0.1:4188 [out.json]
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const BASE = process.argv[2] || 'http://127.0.0.1:4188';
const OUT = process.argv[3];
const PAGES = ['/', '/what-we-do/', '/what-we-do/campaign-operations/', '/what-we-do/marketing-operations/', '/what-we-do/omnichannel-activation/',
  '/what-we-do/lifecycle-optimization/', '/what-we-do/omnichannel-strategy-orchestration/', '/what-we-do/media-planning-operations/',
  '/what-we-do/ai-search-optimization/', '/eventops/', '/ai/', '/how-we-work/', '/who-we-serve/', '/who-we-serve/pharmaceuticals/',
  '/who-we-serve/emerging-biotech/', '/who-we-serve/medtech-diagnostics/', '/who-we-serve/animal-health/', '/case-studies/',
  '/case-studies/launch-ready-marketing-operations/', '/case-studies/integrated-hcp-event-framework/', '/about/', '/contact/', '/rfp/',
  '/trust/', '/cookies/', '/partner-access/', '/thanks/', '/404.html'];
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const collect = () => {
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  let n;
  while ((n = walker.nextNode())) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement;
    if (!el || seen.has(el)) continue;
    seen.add(el);
    if (el.closest('script,style,noscript,template')) continue;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || (r.width === 0 && r.height === 0)) continue;
    const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
    const w = Number(cs.fontWeight);
    const inSvg = !!el.closest('svg');
    const cls = (el.getAttribute('class') || '').toString().split(/\s+/).filter(Boolean).slice(0, 2).join('.');
    const sel = el.tagName.toLowerCase() + (cls ? '.' + cls : '');
    const anc = el.parentElement ? (el.parentElement.tagName.toLowerCase() + (el.parentElement.className && typeof el.parentElement.className === 'string' ? '.' + el.parentElement.className.split(/\s+/)[0] : '')) : '';
    const zone = el.closest('.mega') ? 'mega' : el.closest('#drawer') ? 'drawer' : el.closest('footer') ? 'footer' : el.closest('header') ? 'header' : 'main';
    out.push({ sel, anc, zone, fam, w, ls: cs.letterSpacing, fs: cs.fontSize, inSvg, text: n.nodeValue.trim().slice(0, 40) });
  }
  return out;
};
const rows = [];
async function grab(p, page, state) {
  for (const r of await p.evaluate(collect)) rows.push({ page, state, ...r });
}
for (const path of PAGES) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const res = await p.goto(BASE + path, { waitUntil: 'load' });
  if (!res || res.status() >= 400 && !path.includes('404')) { console.error('skip', path, res && res.status()); await p.close(); continue; }
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => { document.querySelectorAll('details').forEach((d) => { d.open = true; }); });
  await grab(p, path, 'page');
  if (path === '/') {
    for (const btn of await p.$$('.nav__btn')) { await btn.click(); await p.waitForTimeout(300); await grab(p, path, 'mega:' + (await btn.innerText()).trim()); await p.keyboard.press('Escape'); }
  }
  await p.close();
}
const m = await b.newPage({ viewport: { width: 390, height: 844 } });
await m.goto(BASE + '/');
await m.click('.menu-btn'); await m.waitForTimeout(400);
for (const r of await m.evaluate(collect)) if (r.zone === 'drawer') rows.push({ page: '/', state: 'drawer', ...r });
await b.close();
// Flag and de-duplicate by selector+zone+weight+family
const flag = rows.filter((r) => r.w >= 700 || r.fam !== 'Outfit');
const key = (r) => `${r.zone}|${r.sel}|${r.fam}|${r.w}|${r.inSvg ? 'svg' : ''}`;
const groups = new Map();
for (const r of flag) { const k = key(r); if (!groups.has(k)) groups.set(k, { ...r, pages: new Set(), n: 0 }); const g = groups.get(k); g.pages.add(r.page + (r.state !== 'page' ? `[${r.state}]` : '')); g.n++; }
const list = [...groups.values()].sort((a, b) => (a.inSvg - b.inSvg) || b.n - a.n);
for (const g of list) console.log(`${g.inSvg ? 'SVG ' : ''}${g.zone.padEnd(6)} ${g.sel.padEnd(40)} ${g.fam.padEnd(12)} ${g.w} ls=${g.ls} fs=${g.fs} n=${g.n} pages=${g.pages.size} e.g. "${g.text}" [${[...g.pages].slice(0, 2).join(' ')}]`);
console.log(`\n${rows.length} text elements, ${flag.length} flagged (${flag.filter((r) => !r.inSvg).length} outside SVG), ${list.length} distinct`);
const ls = new Map();
for (const r of rows) if (!r.inSvg) ls.set(r.ls, (ls.get(r.ls) || 0) + 1);
console.log('letter-spacing distribution:', JSON.stringify([...ls].sort((a, b) => b[1] - a[1])));
if (OUT) writeFileSync(OUT, JSON.stringify({ rows: rows.length, flagged: list.map((g) => ({ ...g, pages: [...g.pages] })) }, null, 1));
