// CSS/JS coverage, fonts, images/video, SVG complexity and style/layout cost per page, BEFORE vs AFTER.
// Desktop 1350x940 and mobile 412x823, unthrottled. Coverage is taken after load + a full scroll (so
// scroll-revealed rules count as used) - this is the generous measure.
// Usage: node docs/perf-review-2026-11/scripts/coverage.mjs -> out/coverage.json
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'out'); mkdirSync(OUT, { recursive: true });
const VERSIONS = { before: 'http://127.0.0.1:4173', after: 'http://127.0.0.1:4190' };
const PAGES = {
  home: '/', whatwedo: '/what-we-do/', service: '/what-we-do/campaign-operations/', hww: '/how-we-work/',
  industry: '/who-we-serve/pharmaceuticals/', cases: '/case-studies/', case: '/case-studies/oncology-co-commercialized-launch/', contact: '/contact/',
};
const DEV = {
  desktop: { viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true },
};
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const out = {};
for (const v of Object.keys(VERSIONS)) for (const dev of Object.keys(DEV)) for (const [k, path] of Object.entries(PAGES)) {
  const ctx = await browser.newContext({ ...DEV[dev] });
  await ctx.route('**/api/**', (r) => r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204, body: '' }));
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('DOM.enable'); await cdp.send('CSS.enable'); await cdp.send('CSS.startRuleUsageTracking');
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.startPreciseCoverage', { callCount: false, detailed: true });
  await cdp.send('Performance.enable'); await cdp.send('Debugger.enable');
  const sheets = new Map();
  cdp.on('CSS.styleSheetAdded', (e) => sheets.set(e.header.styleSheetId, e.header));
  await page.goto(VERSIONS[v] + path, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const m0 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  await page.evaluate(async () => { const H = document.documentElement.scrollHeight; for (let y = 0; y < H; y += 300) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } scrollTo(0, 0); });
  await page.waitForTimeout(500);
  const { ruleUsage } = await cdp.send('CSS.stopRuleUsageTracking');
  const cssUsed = {}; for (const r of ruleUsage) { if (!r.used) continue; cssUsed[r.styleSheetId] = (cssUsed[r.styleSheetId] || 0) + (r.endOffset - r.startOffset); }
  let cssTotal = 0, cssUsedB = 0;
  for (const [id, h] of sheets) { if (!h.sourceURL || !/site\..*\.css/.test(h.sourceURL)) continue; cssTotal = h.length; cssUsedB = cssUsed[id] || 0; }
  const { result } = await cdp.send('Profiler.takePreciseCoverage');
  let jsTotal = 0, jsUsed = 0;
  for (const s of result.filter((x) => /\/assets\/.*\.js/.test(x.url))) {
    const src = (await cdp.send('Debugger.getScriptSource', { scriptId: s.scriptId }).catch(() => null));
    const len = src ? src.scriptSource.length : 0; jsTotal += len;
    // block-level coverage: count bytes in ranges with count>0, nested ranges override
    const marks = new Uint8Array(len);
    for (const f of s.functions) for (const r of f.ranges) marks.fill(r.count > 0 ? 1 : 0, r.startOffset, r.endOffset);
    jsUsed += marks.reduce((a, b) => a + b, 0);
  }
  const info = await page.evaluate(() => {
    const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden'; };
    const svgs = [...document.querySelectorAll('svg')].map((s) => ({ n: s.querySelectorAll('*').length, vis: vis(s), anim: s.querySelectorAll('[class*="k-draw"],[class*="k-in"],[stroke-dasharray]').length, filters: s.querySelectorAll('filter,mask,clipPath,linearGradient,radialGradient').length, cls: (s.closest('figure,section') || s).className.toString().slice(0, 50) }));
    const imgs = [...document.querySelectorAll('img,video,source,picture')].map((e) => ({ tag: e.tagName.toLowerCase(), src: (e.currentSrc || e.getAttribute('src') || e.getAttribute('srcset') || '').replace(location.origin, ''), loading: e.getAttribute('loading'), fp: e.getAttribute('fetchpriority'), w: e.getAttribute('width'), h: e.getAttribute('height'), preload: e.getAttribute('preload') }));
    const preloads = [...document.querySelectorAll('link[rel=preload]')].map((l) => `${l.as}:${l.getAttribute('href')}`);
    const fonts = [...document.fonts].map((f) => `${f.family}|${f.weight}|${f.status}`);
    const res = performance.getEntriesByType('resource').filter((r) => /woff2|webm|mp4|webp|png|jpg|avif/.test(r.name)).map((r) => ({ u: r.name.replace(location.origin, ''), b: r.encodedBodySize || r.transferSize }));
    const sel = (q) => document.querySelectorAll(q).length;
    return { dom: document.getElementsByTagName('*').length, depth: (() => { let m = 0; const w = (n, d) => { if (d > m) m = d; for (const c of n.children) w(c, d + 1); }; w(document.documentElement, 1); return m; })(),
      svgs: svgs.sort((a, b) => b.n - a.n), svgTotal: svgs.reduce((s, x) => s + x.n + 1, 0), svgHidden: svgs.filter((x) => !x.vis).reduce((s, x) => s + x.n + 1, 0),
      imgs, preloads, fonts, media: res, cv: sel('[style*="content-visibility"]'), willChange: [...document.querySelectorAll('*')].filter((e) => getComputedStyle(e).willChange !== 'auto').length,
      animated: document.getAnimations().length, filtersCss: [...document.querySelectorAll('*')].filter((e) => { const c = getComputedStyle(e); return c.filter !== 'none' || c.backdropFilter !== 'none'; }).length };
  });
  out[`${v}|${dev}|${k}`] = { css: { total: cssTotal, used: cssUsedB, unusedPct: cssTotal ? +(100 * (1 - cssUsedB / cssTotal)).toFixed(1) : null }, js: { total: jsTotal, used: jsUsed, unusedPct: jsTotal ? +(100 * (1 - jsUsed / jsTotal)).toFixed(1) : null },
    loadMetrics: { RecalcStyleCount: m0.RecalcStyleCount, RecalcStyleMs: Math.round(m0.RecalcStyleDuration * 1000), LayoutCount: m0.LayoutCount, LayoutMs: Math.round(m0.LayoutDuration * 1000), ScriptMs: Math.round(m0.ScriptDuration * 1000), TaskMs: Math.round(m0.TaskDuration * 1000), Nodes: m0.Nodes }, ...info };
  console.log(v, dev, k, 'css unused', out[`${v}|${dev}|${k}`].css.unusedPct, 'js unused', out[`${v}|${dev}|${k}`].js.unusedPct, 'dom', info.dom, 'svg', info.svgTotal, 'hidden', info.svgHidden, 'style ms', out[`${v}|${dev}|${k}`].loadMetrics.RecalcStyleMs, 'layout ms', out[`${v}|${dev}|${k}`].loadMetrics.LayoutMs);
  await ctx.close();
}
writeFileSync(join(OUT, 'coverage.json'), JSON.stringify(out, null, 1));
await browser.close();
