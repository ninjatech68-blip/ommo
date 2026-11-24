// Banner copy round: inventory + screenshots of every inner page banner (.phero) at 1440 and 390 px.
// Usage: node docs/visual-rollout/shoot-banner-copy.mjs [siteDir=.out-bcopy] [tag=after] [port=4189]
// Writes shots-banner-copy/<tag>-<page>-<w>.png and <tag>-metrics.json. Serves the build with a
// throwaway DATA_DIR (nothing in local-data/ is touched).
import { chromium } from 'playwright-core';
import path from 'node:path';
import { mkdirSync, mkdtempSync, readdirSync, statSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { startServer } from '../../tests/helpers/serve.mjs';

const SITE = (process.argv[2] || '.out-bcopy').replace(/[^a-z0-9._-]/gi, '');
const TAG = process.argv[3] || 'after';
const PORT = Number(process.argv[4] || 4189);
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const OUT = path.resolve(import.meta.dirname, 'shots-banner-copy');
mkdirSync(OUT, { recursive: true });

// Every built page except home and contact (no .phero), in a stable order.
const pages = [];
const walk = (dir, rel) => {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) { if (f !== 'assets' && f !== 'downloads') walk(p, `${rel}${f}/`); }
    else if (f === 'index.html' && rel !== '/' && rel !== '/contact/') pages.push(rel);
  }
};
walk(path.join(ROOT, SITE), '/');
pages.push('/404.html');
pages.sort();
const nameOf = (u) => (u === '/404.html' ? '404' : u.replace(/^\/|\/$/g, '').replace(/\//g, '--'));

const DATA = mkdtempSync(path.join(tmpdir(), 'ommo-bcopy-shot-'));
const server = await startServer({ port: PORT, env: { SITE_DIR: SITE, DATA_DIR: DATA } });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const result = {};
try {
  for (const w of [1440, 390]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w === 390 ? 844 : 900 }, reducedMotion: 'reduce', deviceScaleFactor: 1, bypassCSP: true });
    await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: 99, at: 'shot' })); } catch (e) { /* */ } });
    for (const u of pages) {
      const page = await ctx.newPage();
      await page.goto(server.base + u, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      const m = await page.evaluate(() => {
        const s = document.querySelector('section.phero');
        if (!s) return null;
        const lines = (el) => { if (!el) return 0; const lh = parseFloat(getComputedStyle(el).lineHeight); const r = el.getBoundingClientRect(); return Math.round(r.height / lh); };
        const t = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
        const vis = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none';
        const copy = s.querySelector('.phero__copy');
        const h1 = copy.querySelector('h1'); const lead = copy.querySelector('.lead'); const kick = copy.querySelector('.kicker');
        const buttons = [...copy.querySelectorAll('a.btn, button.btn')].filter(vis).map(t);
        const links = [...copy.querySelectorAll('a:not(.btn)')].filter((a) => !a.closest('nav') && vis(a)).map(t);
        const rows = [...s.querySelectorAll('.ledger dl > div')].map((d) => ({ dt: t(d.querySelector('dt')), dd: t(d.querySelector('dd')), ddLines: vis(d) ? lines(d.querySelector('dd')) : 0, shown: vis(d) }));
        return { height: Math.round(s.getBoundingClientRect().height), kicker: t(kick), title: t(h1), titleLines: lines(h1), lede: t(lead), ledeLines: lines(lead), buttons, links, rows };
      });
      if (m) {
        result[u] ||= { page: nameOf(u) };
        result[u][w] = m;
        await page.addStyleTag({ content: '.consent, .sticky-cta { visibility: hidden !important; }' });
        const box = await page.$eval('section.phero', (s) => { const r = s.getBoundingClientRect(); return { y: r.top + scrollY, h: r.height }; });
        await page.screenshot({ path: path.join(OUT, `${TAG}-${nameOf(u)}-${w}.png`), clip: { x: 0, y: 0, width: w, height: Math.ceil(box.y + box.h + 24) } });
      }
      await page.close();
    }
    await ctx.close();
  }
} finally {
  await browser.close(); await server.stop(); try { rmSync(DATA, { recursive: true, force: true }); } catch { /* */ }
}
writeFileSync(path.join(OUT, `${TAG}-metrics.json`), JSON.stringify(result, null, 1));
for (const [u, r] of Object.entries(result)) {
  const a = r[1440], b = r[390];
  console.log(`${String(a?.height).padStart(4)} / ${String(b?.height).padStart(4)}  T${a?.titleLines}/${b?.titleLines} L${a?.ledeLines}/${b?.ledeLines}  t${a?.title.length} l${a?.lede.length}  ${u}`);
}
