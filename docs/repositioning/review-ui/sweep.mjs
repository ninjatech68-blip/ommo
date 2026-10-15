// Review sweep: every sitemap page + /contact/ /rfp/ at 1440, 1024, 390.
// Screenshots, axe (1440 + 390), overflow, headings, small targets.
//   node docs/repositioning/review-ui/sweep.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';
const require = createRequire(import.meta.url);
const axeSrc = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const BASE = 'http://127.0.0.1:4173';
const OUT = 'docs/repositioning/review-ui/shots';
mkdirSync(OUT, { recursive: true });
const sm = readFileSync('dist/sitemap.xml', 'utf8');
const paths = [...sm.matchAll(/<loc>https:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]);
for (const p of ['/contact/', '/rfp/']) if (!paths.includes(p)) paths.push(p);
const VPS = { 1440: { width: 1440, height: 900 }, 1024: { width: 1024, height: 768 }, 390: { width: 390, height: 844 } };
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const results = [];
const slug = (p) => (p === '/' ? 'home' : p.replace(/^\/|\/$/g, '').replace(/\//g, '__'));
for (const [vw, vp] of Object.entries(VPS)) {
  const ctx = await browser.newContext({ viewport: vp, bypassCSP: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1' })); } catch (e) {} });
  for (const path of paths) {
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await page.evaluate(async () => { await document.fonts.ready; for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } window.scrollTo(0, 0); });
    await page.waitForTimeout(300);
    const info = await page.evaluate((vw) => {
      const W = document.documentElement.clientWidth;
      const over = [];
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (!r.width || getComputedStyle(el).position === 'fixed') continue;
        if (r.right > W + 1 || r.left < -1) {
          let p = el.parentElement, clipped = false;
          while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if (o !== 'visible') { clipped = true; break; } p = p.parentElement; }
          if (!clipped && !el.closest('.visually-hidden,[hidden],.skip-link')) over.push((el.className && typeof el.className === 'string' ? el.tagName.toLowerCase() + '.' + el.className.split(' ')[0] : el.tagName.toLowerCase()) + ' r=' + Math.round(r.right) + ' l=' + Math.round(r.left));
        }
      }
      const heads = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter((h) => h.offsetParent || getComputedStyle(h).position === 'fixed').map((h) => h.tagName[1] + ' ' + h.textContent.trim().replace(/\s+/g, ' ').slice(0, 70));
      let skips = []; let prev = 0;
      for (const h of heads) { const l = +h[0]; if (prev && l > prev + 1) skips.push(h); prev = l; }
      const small = [];
      for (const el of document.querySelectorAll('a[href],button,input,select,textarea,summary,[role=button],[tabindex]:not([tabindex="-1"])')) {
        const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
        if (!r.width || cs.visibility === 'hidden' || el.closest('[hidden],.visually-hidden')) continue;
        if (cs.display === 'inline' && el.closest('p,li,dd,td') && el.tagName === 'A') continue; // inline-in-sentence exception
        if (r.width < 24 || r.height < 24) small.push(el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '') + ' "' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30) + '" ' + Math.round(r.width) + 'x' + Math.round(r.height));
      }
      const ph = document.querySelectorAll('[data-placeholder]').length;
      const drawings = document.querySelectorAll('.drawing, [data-drawing], svg.drawing, .bp-drawing').length;
      return { W, sw: document.documentElement.scrollWidth, over: [...new Set(over)].slice(0, 12), heads, skips, h1: heads.filter((h) => h[0] === '1').length, small: [...new Set(small)].slice(0, 25), ph, drawings };
    }, +vw);
    await page.screenshot({ path: `${OUT}/${slug(path)}-${vw}.png`, fullPage: true });
    let axe = null;
    if (vw !== '1024') {
      await page.addScriptTag({ content: axeSrc });
      axe = await page.evaluate(async () => {
        const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
        return r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, nodes: v.nodes.slice(0, 5).map((n) => ({ t: n.target.join(' '), s: (n.failureSummary || '').split('\n').slice(1, 3).join(' ').slice(0, 220) })) }));
      });
    }
    results.push({ path, vw, ...info, axe, errs });
    process.stdout.write(`${vw} ${path} sw=${info.sw}/${info.W} axe=${axe ? axe.map((a) => a.id + ':' + a.n).join(',') : '-'}\n`);
    await page.close();
  }
  await ctx.close();
}
await browser.close();
writeFileSync('docs/repositioning/review-ui/sweep.json', JSON.stringify(results, null, 1));
