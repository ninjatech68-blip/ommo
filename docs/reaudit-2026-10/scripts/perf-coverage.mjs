// Unused CSS/JS per page (Chrome coverage, desktop and mobile, unthrottled, after a full scroll),
// plus font, image and render-blocking facts. Re-audit copy (15 Oct 2026), against the own production build.
// Usage: node docs/reaudit-2026-10/scripts/perf-coverage.mjs
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out'); mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:4761'; // re-audit: own production build
const PAGES = ['/', '/what-we-do/', '/what-we-do/campaign-operations/', '/eventops/', '/how-we-work/', '/case-studies/', '/case-studies/oncology-co-commercialized-launch/', '/contact/'];
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const out = [];
for (const [dev, opt] of [['desktop', { viewport: { width: 1350, height: 940 } }], ['mobile', { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true }]]) {
  for (const p of PAGES) {
    const ctx = await browser.newContext(opt);
    await ctx.route('**/api/events', (r) => r.fulfill({ status: 204, body: '' }));
    const page = await ctx.newPage();
    await page.coverage.startCSSCoverage(); await page.coverage.startJSCoverage({ resetOnNavigation: false });
    await page.goto(BASE + p, { waitUntil: 'load' });
    await page.evaluate(async () => { const H = document.documentElement.scrollHeight; for (let y = 0; y <= H; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } });
    await page.waitForTimeout(800);
    const css = await page.coverage.stopCSSCoverage(); const js = await page.coverage.stopJSCoverage();
    const used = (e) => e.ranges.reduce((s, r) => s + r.end - r.start, 0);
    const jsUsed = (e) => { // V8 block coverage: count bytes in functions with count > 0 at top level approximation
      let u = 0; for (const f of e.functions) for (const r of f.ranges) if (r.count > 0 && f.ranges.indexOf(r) === 0) u += r.endOffset - r.startOffset; return Math.min(u, e.source?.length || u); };
    const facts = await page.evaluate(() => ({
      imgs: [...document.images].map((i) => ({ src: i.currentSrc.replace(location.origin, ''), natural: `${i.naturalWidth}x${i.naturalHeight}`, shown: `${Math.round(i.getBoundingClientRect().width)}x${Math.round(i.getBoundingClientRect().height)}`, loading: i.loading, dims: i.hasAttribute('width') && i.hasAttribute('height') })),
      fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight} ${f.display}`),
      blocking: [...document.querySelectorAll('head link[rel=stylesheet], head script[src]:not([defer]):not([async]):not([type=module])')].map((e) => e.href || e.src),
      cv: [...document.querySelectorAll('*')].filter((e) => getComputedStyle(e).contentVisibility === 'auto').length,
      dom: document.querySelectorAll('*').length, depth: (() => { let m = 0; const w = (n, d) => { m = Math.max(m, d); for (const c of n.children) w(c, d + 1); }; w(document.documentElement, 0); return m; })(),
      svgNodes: document.querySelectorAll('svg *').length,
    }));
    out.push({ dev, path: p,
      css: css.map((e) => ({ url: e.url.replace(BASE, ''), bytes: e.text.length, usedPct: +(100 * used(e) / e.text.length).toFixed(1) })),
      js: js.filter((e) => e.url.startsWith(BASE)).map((e) => ({ url: e.url.replace(BASE, ''), bytes: (e.source || '').length })),
      ...facts });
    await ctx.close();
  }
}
await browser.close();
writeFileSync(join(OUT, 'perf-coverage.json'), JSON.stringify(out, null, 1));
for (const r of out) console.log(r.dev, r.path, 'CSS used', r.css.map((c) => c.usedPct + '%').join(','), 'DOM', r.dom, 'depth', r.depth, 'svg', r.svgNodes, 'cv', r.cv, 'imgs', r.imgs.length, 'blocking', r.blocking.length);
