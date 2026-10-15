// Keyboard-only walkthrough: Tab through each page start to end and check every stop for a
// visible focus indicator (style change on focus), being on screen, and not being entirely or
// partly covered by sticky/fixed chrome (2.4.11 / 2.4.12). Runs with and without the consent banner.
//   node docs/audit-2026-10/scripts/a11y-keyboard.mjs [surface]
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:4247';
const ST = 'docs/reaudit-2026-10/scripts/.state';
const surface = process.argv[2] || 'public';
const sets = {
  public: ['/', '/what-we-do/', '/what-we-do/campaign-operations/', '/eventops/', '/ai/', '/who-we-serve/pharmaceuticals/', '/how-we-work/', '/about/', '/case-studies/', '/case-studies/pain-relief-portfolio-market-share/', '/rfp/', '/trust/', '/contact/', '/partner-access/', '/nope-404/'],
  admin: ['/admin', '/admin/cases', '/admin/cases/pain-relief-portfolio-market-share', '/admin/content/services/campaign-operations', '/admin/leads', '/admin/leads/2a76de132c7a85d3', '/admin/partners', '/admin/partners/1', '/admin/partner-resources/1', '/admin/publish', '/admin/settings', '/admin/cases/new', '/admin/account'],
  anon: ['/admin/login', '/partner/login'],
  partner: ['/partner/', '/partner/password'],
};
const storage = { admin: `${ST}/admin.json`, partner: `${ST}/partner.json` }[surface];
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const probe = () => {
  const e = document.activeElement;
  if (!e || e === document.body || e === document.documentElement) return { body: true };
  const r = e.getBoundingClientRect();
  const id = `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}.${String(e.className).split(' ')[0]} "${(e.getAttribute('aria-label') || e.innerText || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
  // Visible indicator: compare the focused style with the same element blurred.
  const pick = (el) => { const c = getComputedStyle(el); return [c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 ? c.outlineStyle + c.outlineWidth + c.outlineColor : '', c.boxShadow, c.backgroundColor, c.borderColor, c.color, c.textDecorationLine].join('|'); };
  const card = e.closest('.card');
  const focusedStyle = pick(e) + (card ? pick(card) : '') + (e.closest('.choice') ? pick(e.closest('.choice')) : '') + (e.parentElement ? pick(e.parentElement) : '');
  const oc = getComputedStyle(e);
  const outlineInfo = { style: oc.outlineStyle, width: oc.outlineWidth, color: oc.outlineColor, offset: oc.outlineOffset };
  // Covered by another element? Sample 5 points inside the box (inset 3 px).
  const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 3, r.top + 3], [r.right - 3, r.top + 3], [r.left + 3, r.bottom - 3], [r.right - 3, r.bottom - 3]];
  let covered = 0, offscreen = 0; const by = new Set();
  for (const [x, y] of pts) {
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) { offscreen++; continue; }
    const t = document.elementFromPoint(x, y);
    if (!t || e.contains(t) || t.contains(e) || (e.labels && [...e.labels].some((l) => l.contains(t)))) continue;
    // A sibling decorative overlay inside the same widget does not hide focus.
    const fixedAnc = (n) => { while (n && n !== document.body) { const p = getComputedStyle(n).position; if (p === 'fixed' || p === 'sticky') return n; n = n.parentElement; } return null; };
    const f = fixedAnc(t);
    if (f && !f.contains(e)) { covered++; by.add(`${f.tagName.toLowerCase()}.${String(f.className).split(' ')[0]}`); }
  }
  return { id, r: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }, focusedStyle, outlineInfo, covered, offscreen, by: [...by] };
};
const blurStyle = () => {
  const e = window.__last; if (!e) return '';
  const pick = (el) => { const c = getComputedStyle(el); return [c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 ? c.outlineStyle + c.outlineWidth + c.outlineColor : '', c.boxShadow, c.backgroundColor, c.borderColor, c.color, c.textDecorationLine].join('|'); };
  const card = e.closest('.card');
  return pick(e) + (card ? pick(card) : '') + (e.closest('.choice') ? pick(e.closest('.choice')) : '') + (e.parentElement ? pick(e.parentElement) : '');
};
const results = [];
for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 256 }]) {
  for (const withBanner of [true, false]) {
    if (surface !== 'public' && withBanner) continue;
    const ctx = await browser.newContext({ viewport: vp, storageState: storage, reducedMotion: 'reduce' });
    if (!withBanner) await ctx.addInitScript(() => { try { localStorage.setItem('oco-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })); } catch (e) {} });
    const page = await ctx.newPage();
    for (const p of sets[surface]) {
      if (vp.width === 320 && !['/', '/contact/', '/what-we-do/', '/admin/leads', '/admin/cases/pain-relief-portfolio-market-share', '/admin/login', '/partner/'].includes(p)) continue;
      await page.goto(BASE + p, { waitUntil: 'load' }); await page.waitForTimeout(300);
      const stops = []; const seen = new Map(); let bodyHits = 0;
      for (let i = 0; i < 400; i++) {
        await page.keyboard.press('Tab');
        await page.waitForTimeout(vp.width === 320 ? 60 : 25);
        const s = await page.evaluate(probe);
        if (s.body) { bodyHits++; if (bodyHits > 1 || i > 5) break; continue; }
        // unobscure() in nav.js runs after ~450 ms; re-measure covered stops after it settles.
        if (s.covered) { await page.waitForTimeout(1000); Object.assign(s, await page.evaluate(probe)); }
        await page.evaluate(() => { window.__last = document.activeElement; });
        const key = s.id + s.r.x + ',' + s.r.y;
        // Blur to compare styles
        await page.evaluate(() => { const e = document.activeElement; e.dataset.kbTab = '1'; e.blur(); });
        const unfocused = await page.evaluate(blurStyle);
        await page.evaluate(() => { const e = window.__last; e.focus({ preventScroll: true }); delete e.dataset.kbTab; });
        s.indicator = unfocused !== s.focusedStyle;
        stops.push(s);
        const n = (seen.get(s.id) || 0) + 1; seen.set(s.id, n);
        if (n > 3 && !/Verify/.test(s.id)) break;   // looped back to the top
        if (stops.length > 2 && stops[0].id === s.id) break;
      }
      const noInd = stops.filter((s) => !s.indicator);
      const fullCover = stops.filter((s) => s.covered >= 5 - s.offscreen && s.covered > 0);
      const partCover = stops.filter((s) => s.covered > 0 && !(s.covered >= 5 - s.offscreen));
      const off = stops.filter((s) => s.offscreen === 5);
      results.push({ surface, p, vp: vp.width + 'x' + vp.height, banner: withBanner, stops: stops.length, noIndicator: noInd.map((s) => s.id), fullCover: fullCover.map((s) => `${s.id} by ${s.by}`), partCover: partCover.map((s) => `${s.id} ${s.covered}/5 by ${s.by}`), offscreen: off.map((s) => s.id), order: stops.slice(0, 30).map((s) => s.id) });
      console.log(surface, vp.width + 'x' + vp.height, withBanner ? 'banner' : 'nobanner', p, 'stops', stops.length, 'noInd', noInd.length, 'fullCover', fullCover.length, 'partCover', partCover.length, 'offscreen', off.length);
      if (noInd.length) console.log('   noInd:', noInd.slice(0, 5).map((s) => s.id).join(' | '));
      if (fullCover.length) console.log('   FULL:', fullCover.slice(0, 5).map((s) => `${s.id} by ${s.by}`).join(' | '));
      if (partCover.length) console.log('   part:', partCover.slice(0, 4).map((s) => `${s.id} ${s.covered}/5 by ${s.by}`).join(' | '));
      if (off.length) console.log('   off:', off.slice(0, 4).map((s) => s.id).join(' | '));
    }
    await ctx.close();
  }
}
writeFileSync(`${ST}/keyboard-${surface}.json`, JSON.stringify(results, null, 1));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
