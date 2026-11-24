// What we do operations map (fix round, Nov 2026): replaces the pinned scroll panels.
// Checks, on / (prefix "home") and /what-we-do/ (prefix "wwd"):
//   - every group and offering is visible and linked, with and without JS, with its analytics attributes
//   - no pinned scroll: nothing sticky in the map, and the map is about one screen tall on desktop
//   - nothing clips: every card sits inside its lane and its text fits the card; no sideways scroll at 320 px
//   - anchors: #<prefix>-<group> (and the older #<group> / #offer-<group> forms) land on that lane below the header
//     and light it up (:target); the mega menu group link opens that group on /what-we-do/
//   - keyboard: Tab walks every card in reading order, each focused card is in view with a visible focus ring
//   - reduced motion: no transitions and no hover lift
//
//   node tests/offer-scroll-e2e.mjs [siteDir=dist]
//   Env: E2E_PORT (preferred port), CHROME. Serves the build with a throwaway DATA_DIR; nothing in local-data/ is touched.
import { chromium } from 'playwright-core';
import { startServer } from './helpers/serve.mjs';
import { mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = (process.argv[2] || 'dist').replace(/[^a-z0-9._-]/gi, '');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
if (!existsSync(join(ROOT, SITE, 'index.html'))) { console.error(`No build in ${SITE}/. Build first (e.g. OMMO_OUT=x npm run build).`); process.exit(2); }
const OFFER = JSON.parse(readFileSync(join(ROOT, 'content', 'offer.json'), 'utf8'));
const GROUPS = OFFER.groups.map((g) => g.id);
const HREFS = OFFER.groups.flatMap((g) => g.items.map((it) => it.href));
const DATA = mkdtempSync(join(tmpdir(), 'ommo-offer-e2e-'));
const server = await startServer({ port: Number(process.env.E2E_PORT) || 0, env: { SITE_DIR: SITE, DATA_DIR: DATA } });
const BASE = server.base;
const PAGES = [['/', 'home'], ['/what-we-do/', 'wwd']];
const CONSENT = () => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: 99, at: 'e2e' })); } catch (e) { /* */ } };

let fails = 0; let passes = 0;
const check = (ok, name, detail = '') => { if (ok) { passes++; console.log(`  ok   ${name}`); } else { fails++; console.log(`  FAIL ${name}${detail ? ` -- ${detail}` : ''}`); } };
// Wait until the page stops scrolling (smooth scroll-behavior, late layout).
const settle = (page) => page.evaluate(() => new Promise((r) => { let last = -1, same = 0; const t0 = performance.now(); (function tick() { const y = scrollY; same = y === last ? same + 1 : 0; last = y; if (same >= 6 || performance.now() - t0 > 4000) r(); else requestAnimationFrame(tick); })(); }));
const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

// Layout facts for the map at the current viewport.
const layout = (page) => page.evaluate(() => {
  const root = document.querySelector('[data-offer]');
  const lanes = [...root.querySelectorAll('.omap__lane')];
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.9; };
  const clipped = [];
  for (const lane of lanes) {
    const L = lane.getBoundingClientRect();
    for (const a of lane.querySelectorAll('.offer-card')) {
      const r = a.getBoundingClientRect();
      if (r.left < L.left - 1 || r.right > L.right + 1 || r.top < L.top - 1 || r.bottom > L.bottom + 1) clipped.push(`${a.getAttribute('href')} outside lane`);
      if (a.scrollWidth > a.clientWidth + 1 || a.scrollHeight > a.clientHeight + 1) clipped.push(`${a.getAttribute('href')} text overflows`);
      for (const t of a.querySelectorAll('.offer-card__title, .offer-card__eyebrow')) { const tr = t.getBoundingClientRect(); if (tr.right > r.right + 1 || tr.bottom > r.bottom + 1) clipped.push(`${a.getAttribute('href')} ${t.className} cut`); }
    }
  }
  const sticky = [root, ...root.querySelectorAll('*')].some((el) => { const p = getComputedStyle(el).position; return p === 'sticky' || p === 'fixed'; });
  return {
    ids: lanes.map((l) => l.id), groups: lanes.map((l) => l.getAttribute('data-group')),
    lanesVisible: lanes.every(vis),
    cards: [...root.querySelectorAll('.offer-card')].filter(vis).map((a) => ({ href: a.getAttribute('href'), track: a.getAttribute('data-track'), sol: a.getAttribute('data-solution') })),
    clipped, sticky, mapH: Math.round(root.getBoundingClientRect().height), vh: innerHeight,
    hscroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  };
});

const browser = await chromium.launch({ executablePath: CHROME });
try {
  // ---- layout at every width
  for (const [w, h] of [[1440, 900], [1024, 768], [390, 844], [320, 640]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript(CONSENT);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    for (const [path, prefix] of PAGES) {
      const tag = `${path} ${w}x${h}`;
      await page.goto(BASE + path, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForSelector('[data-offer][data-offer-ready]', { timeout: 5000 }).catch(() => {});
      const L = await layout(page);
      check(JSON.stringify(L.ids) === JSON.stringify(GROUPS.map((g) => `${prefix}-${g}`)) && L.lanesVisible, `${tag}: all ${GROUPS.length} groups shown as lanes with their anchor ids`, L.ids.join(' '));
      const hrefs = L.cards.map((c) => c.href);
      check(HREFS.every((x) => hrefs.includes(x)) && hrefs.length === HREFS.length, `${tag}: every service and cell visible and linked (${HREFS.length})`, `${hrefs.length} visible`);
      check(L.cards.every((c) => c.track === 'solution_tile_click' || c.track === 'outbound_click') && L.cards.filter((c) => c.track === 'solution_tile_click').every((c) => c.sol), `${tag}: analytics data-track attributes on every card`);
      check(!L.clipped.length, `${tag}: no card is clipped`, L.clipped.slice(0, 4).join('; '));
      check(!L.hscroll, `${tag}: no horizontal scroll`);
      check(!L.sticky, `${tag}: nothing pinned (no sticky or fixed element in the map)`);
      if (w >= 1024) check(L.mapH <= (w >= 1280 ? 1.6 : 2) * L.vh, `${tag}: map is about a screen tall, no scroll track`, `${L.mapH}px at ${L.vh}px`);
    }
    check(!errors.length, `${w}x${h}: no page errors`, errors.join('; '));
    await ctx.close();
  }

  // ---- anchors
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(CONSENT);
    const page = await ctx.newPage();
    const landed = (id) => page.evaluate((i) => { const el = document.getElementById(i); const r = el.getBoundingClientRect(); const hd = document.querySelector('.hdr').getBoundingClientRect(); return { top: Math.round(r.top), hdr: Math.round(hd.bottom), target: el.matches(':target') || el.classList.contains('is-target'), lit: getComputedStyle(el, '::before').opacity === '1', hash: location.hash }; }, id);
    for (const [path, prefix] of PAGES) {
      for (const g of [GROUPS[GROUPS.length - 1], GROUPS[1]]) {
        await page.goto(`${BASE}${path}#${prefix}-${g}`, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready); await settle(page);
        const r = await landed(`${prefix}-${g}`);
        check(r.target && r.lit && r.top >= r.hdr - 2 && r.top <= r.hdr + 120, `${path}#${prefix}-${g}: lands on the lane below the header and lights it up`, JSON.stringify(r));
      }
      // Older forms: the bare group id and #offer-<group> (QA D4).
      for (const form of [GROUPS[2], `offer-${GROUPS[2]}`]) {
        await page.goto(`${BASE}${path}#${form}`, { waitUntil: 'load' });
        await settle(page);
        const r = await landed(`${prefix}-${GROUPS[2]}`);
        check(r.target && r.top >= r.hdr - 2 && r.top <= r.hdr + 120 && r.hash === `#${prefix}-${GROUPS[2]}`, `${path}#${form}: mapped to the lane`, JSON.stringify(r));
      }
    }
    // In-page hash change (no reload) also lands.
    await page.goto(BASE + '/what-we-do/', { waitUntil: 'load' });
    await page.evaluate((g) => { location.hash = `wwd-${g}`; }, GROUPS[3]); await settle(page);
    const hc = await landed(`wwd-${GROUPS[3]}`);
    check(hc.target && hc.top >= hc.hdr - 2 && hc.top <= hc.hdr + 120, 'hash change on /what-we-do/ scrolls to the lane', JSON.stringify(hc));
    // The mega menu group title opens that group on /what-we-do/.
    await page.goto(BASE + '/', { waitUntil: 'load' });
    await page.click('[aria-controls="mega-services"]');
    await page.click(`#mega-services a[href="/what-we-do/#wwd-${GROUPS[2]}"]`);
    await page.waitForURL(`**/what-we-do/#wwd-${GROUPS[2]}`); await settle(page);
    const mm = await landed(`wwd-${GROUPS[2]}`);
    check(mm.target && mm.top >= mm.hdr - 2 && mm.top < 900, 'mega menu group link lands on that lane on /what-we-do/', JSON.stringify(mm));
    await ctx.close();
  }

  // ---- keyboard
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript(CONSENT);
    const page = await ctx.newPage();
    for (const [path] of PAGES) {
      await page.goto(BASE + path, { waitUntil: 'load' });
      const first = await page.$eval('[data-offer] .offer-card', (a) => a.getAttribute('href'));
      await page.focus('[data-offer] .offer-card'); await settle(page);
      const order = []; const bad = [];
      for (let k = 0; k < HREFS.length; k++) {
        if (k) { await page.keyboard.press('Tab'); await settle(page); }
        const s = await page.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); const cs = getComputedStyle(a); const hd = document.querySelector('.hdr').getBoundingClientRect(); return { href: a.getAttribute('href'), card: a.classList.contains('offer-card'), inView: r.top >= Math.min(hd.bottom, 120) - 2 && r.bottom <= innerHeight + 1, ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 }; });
        order.push(s.href);
        if (!s.card || !s.inView || !s.ring) bad.push(`${s.href}${s.card ? '' : ' (not a card)'}${s.inView ? '' : ' (out of view)'}${s.ring ? '' : ' (no ring)'}`);
      }
      check(order[0] === first && JSON.stringify(order) === JSON.stringify(HREFS), `${path} ${w}: Tab walks every card in reading order`, order.join(' '));
      check(!bad.length, `${path} ${w}: each focused card is in view with a visible focus ring`, bad.slice(0, 3).join('; '));
      // Enter follows the focused card.
      await page.goto(BASE + path, { waitUntil: 'load' });
      await page.focus('[data-offer] .offer-card');
      await Promise.all([page.waitForURL((u) => new URL(u).pathname === new URL(BASE + HREFS[0]).pathname, { timeout: 5000 }).catch(() => {}), page.keyboard.press('Enter')]);
      check(new URL(page.url()).pathname === new URL(BASE + HREFS[0]).pathname, `${path} ${w}: Enter on a card opens its page`, page.url());
    }
    await ctx.close();
  }

  // ---- reduced motion
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    await ctx.addInitScript(CONSENT);
    const page = await ctx.newPage();
    for (const [path] of PAGES) {
      await page.goto(BASE + path, { waitUntil: 'load' });
      const card = await page.$('[data-offer] .omap__lane:nth-child(2) .offer-card');
      await card.scrollIntoViewIfNeeded(); await card.hover(); await frames(page);
      const s = await page.evaluate(() => { const a = document.querySelector('[data-offer] .omap__lane:nth-child(2) .offer-card'); const cs = getComputedStyle(a); const lane = a.closest('.omap__lane'); return { tr: cs.transform, dur: cs.transitionDuration, laneDur: getComputedStyle(lane).transitionDuration, lit: getComputedStyle(lane, '::before').opacity }; });
      check((s.tr === 'none' || s.tr === 'matrix(1, 0, 0, 1, 0, 0)') && s.dur.split(',').every((d) => parseFloat(d) <= 0.001) && s.laneDur.split(',').every((d) => parseFloat(d) <= 0.001) && s.lit === '1', `${path} reduced motion: no transitions or hover lift; the lane still lights up`, JSON.stringify(s));
      const L = await layout(page);
      check(L.lanesVisible && L.cards.length === HREFS.length && !L.clipped.length, `${path} reduced motion: complete still map`);
    }
    await ctx.close();
  }

  // ---- without JavaScript
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
    const page = await ctx.newPage();
    for (const [path, prefix] of PAGES) {
      await page.goto(`${BASE}${path}#${prefix}-${GROUPS[3]}`, { waitUntil: 'load' });
      const L = await layout(page);
      await page.waitForTimeout(1500);   // no rAF without JS; let the smooth fragment scroll finish
      const top = await page.$eval(`#${prefix}-${GROUPS[3]}`, (e) => Math.round(e.getBoundingClientRect().top));
      check(L.lanesVisible && L.cards.length === HREFS.length && !L.clipped.length, `${path} without JS: every group and service readable`, `${L.cards.length} cards`);
      check(top >= 0 && top < 300, `${path} without JS: the anchor still lands on its lane`, `top ${top}`);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  await server.stop();
  try { rmSync(DATA, { recursive: true, force: true }); } catch { /* Windows may hold the db briefly */ }
}
console.log(`\nOffer map E2E: ${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
