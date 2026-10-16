// Offer panels, scroll mode: scrolling through the track must slide the groups (regression, Sprint 1).
// At each step position f (in track steps) the open group and the item slide geometry are checked:
// f = 0.1 -> 01, 1.2 -> 02, 2.2 -> 03, 3.1 -> 04, and the visible widths change between steps.
//
//   node tests/offer-scroll-e2e.mjs [siteDir=dist]
//   Env: E2E_PORT (4197), CHROME. Serves the build with a throwaway DATA_DIR; nothing in local-data/ is touched.
import { chromium } from 'playwright-core';
import { startServer } from './helpers/serve.mjs';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = (process.argv[2] || 'dist').replace(/[^a-z0-9._-]/gi, '');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
if (!existsSync(join(ROOT, SITE, 'index.html'))) { console.error(`No build in ${SITE}/. Build first (e.g. OMMO_OUT=x npm run build).`); process.exit(2); }
const DATA = mkdtempSync(join(tmpdir(), 'ommo-offer-e2e-'));
// E2E_PORT is a preference: on a clash the helper moves to a free port; it waits for /healthz (no fixed sleeps).
const server = await startServer({ port: Number(process.env.E2E_PORT) || 0, env: { SITE_DIR: SITE, DATA_DIR: DATA } });
const BASE = server.base;

let fails = 0; let passes = 0;
const check = (ok, name, detail = '') => { if (ok) { passes++; console.log(`  ok   ${name}`); } else { fails++; console.log(`  FAIL ${name}${detail ? ` -- ${detail}` : ''}`); } };
const browser = await chromium.launch({ executablePath: CHROME });
try {
  for (const path of ['/', '/what-we-do/']) {
    for (const [w, h] of [[1440, 900], [1366, 625]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      const page = await ctx.newPage();
      const errors = []; page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(BASE + path, { waitUntil: 'load' });
      await page.waitForTimeout(500);
      const geo = await page.evaluate(() => {
        const t = document.querySelector('[data-offer-track]'); const f = t && t.querySelector('.offer__frame'); const root = document.querySelector('[data-offer]');
        const n = root.querySelectorAll('.offer__item').length;
        return { mode: root.getAttribute('data-offer-mode'), docTop: t.getBoundingClientRect().top + scrollY, top: parseFloat(t.style.getPropertyValue('--offer-top')) || 0, step: parseFloat(t.style.getPropertyValue('--offer-step')) || 0, scrollRange: t.offsetHeight - f.offsetHeight, vh: innerHeight, n };
      });
      const tag = `${path} ${w}x${h}`;
      check(geo.mode === 'scroll' && geo.step > 200, `${tag}: scroll mode with a measured track`, JSON.stringify(geo));
      // Final round (UX R-P1-2): the pinned scroll is about 40% shorter than the old 4 steps of 80% of the screen.
      check(geo.scrollRange <= 0.62 * 4 * 0.8 * geo.vh && geo.scrollRange >= (geo.n - 1) * geo.step, `${tag}: pinned scroll is at most 62% of the old length`, `${geo.scrollRange}px vs old ${Math.round(4 * 0.8 * geo.vh)}px`);
      // No repaint per frame: groups slide by transform (content in a body layer), never by clip-path.
      check(await page.evaluate(() => [...document.querySelectorAll('[data-offer] .offer__item')].every((it) => !it.style.clipPath && it.querySelector(':scope > .offer__body'))), `${tag}: groups slide by transform (body layer, no clip-path)`);
      const seen = [];
      for (const [f, want] of [[0.1, 0], [1.2, 1], [2.2, 2], [3.1, 3]]) {
        await page.evaluate((y) => window.scrollTo(0, y), Math.round(geo.docTop - geo.top + f * geo.step));
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        const s = await page.evaluate(() => {
          const items = [...document.querySelectorAll('[data-offer] .offer__item')];
          const open = items.findIndex((it) => it.classList.contains('is-open') && !it.querySelector('.offer__panel').inert);
          // Visible width of each group: from its body's left edge to the group's (clipping) right edge.
          const widths = items.map((it) => { const b = it.querySelector('.offer__body'); const r = it.getBoundingClientRect(); return Math.round(b ? r.right - b.getBoundingClientRect().left : r.width); });
          return { open, widths };
        });
        seen.push(s);
        check(s.open === want, `${tag}: at step ${f} group 0${want + 1} is open`, `open 0${s.open + 1}, widths ${s.widths.join('/')}`);
      }
      check(seen[0].widths.join() !== seen[1].widths.join() && seen[1].widths[1] > seen[1].widths[0], `${tag}: widths change as the slide moves (01 -> 02)`, `${seen[0].widths.join('/')} -> ${seen[1].widths.join('/')}`);
      check(!errors.length, `${tag}: no page errors`, errors.join('; '));
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  await server.stop();
  try { rmSync(DATA, { recursive: true, force: true }); } catch { /* Windows may hold the db briefly */ }
}
console.log(`\nOffer scroll E2E: ${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
