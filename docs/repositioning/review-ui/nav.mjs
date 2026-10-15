// Mega menu, drawer, footer, hero video, filter, #team, focus-obscured walk.
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:4173';
const OUT = 'docs/repositioning/review-ui/shots';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const R = {};
async function mk(w, h, opts = {}, consent = true) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...opts });
  if (consent) await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1' })); } catch (e) {} });
  const page = await ctx.newPage();
  return { ctx, page };
}
const act = (page) => page.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); return { tag: a.tagName, cls: String(a.className).slice(0, 40), txt: (a.textContent || a.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40), top: Math.round(r.top), bottom: Math.round(r.bottom) }; });

// ---- Mega menu 1440 + 1024
for (const w of [1440, 1024]) {
  const { ctx, page } = await mk(w, 900);
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  const navVis = await page.evaluate(() => { const n = document.querySelector('.nav'); return n && getComputedStyle(n).display !== 'none'; });
  R[`mega-${w}-navVisible`] = navVis;
  if (navVis) {
    await page.locator('button[aria-controls="mega-services"]').click(); await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/mega-services-${w}.png` });
    R[`mega-${w}`] = await page.evaluate(() => { const m = document.getElementById('mega-services'); const r = m.getBoundingClientRect(); const cols = [...m.querySelectorAll('.mega__col')].map((c) => { const cr = c.getBoundingClientRect(); return [c.querySelector('.mega__col-title').textContent.trim(), Math.round(cr.left), Math.round(cr.width), Math.round(cr.height)]; }); const t = [...m.querySelectorAll('.mega__col-title')].map((x) => { const s = x.getBoundingClientRect(); return Math.round(s.height); }); return { hidden: m.hidden, h: Math.round(r.height), bottom: Math.round(r.bottom), vh: innerHeight, cols, titleHeights: t, sw: document.documentElement.scrollWidth }; });
    // keyboard: Esc closes and returns focus
    await page.keyboard.press('Tab'); R[`mega-${w}-tab1`] = await act(page);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    R[`mega-${w}-esc`] = { focus: await act(page), hidden: await page.evaluate(() => document.getElementById('mega-services').hidden) };
    // keyboard open with Enter and arrow
    await page.locator('button[aria-controls="mega-industries"]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/mega-industries-${w}.png` });
    R[`mega-${w}-industries`] = await page.evaluate(() => ({ hidden: document.getElementById('mega-industries').hidden, titles: [...document.querySelectorAll('#mega-industries .mega__col-title')].map((x) => x.textContent.trim()) }));
    // Tab out of menu: does it close?
    for (let i = 0; i < 40; i++) await page.keyboard.press('Tab');
    R[`mega-${w}-tabout`] = { hidden: await page.evaluate(() => document.getElementById('mega-industries').hidden), focus: await act(page) };
  }
  await ctx.close();
}
// mega link on /what-we-do/ to group 04 (same-page hash)
{
  const { ctx, page } = await mk(1440, 900);
  await page.goto(BASE + '/what-we-do/', { waitUntil: 'networkidle' });
  await page.locator('button[aria-controls="mega-services"]').click(); await page.waitForTimeout(300);
  await page.locator('#mega-services a[href="/what-we-do/#wwd-growth"]').click(); await page.waitForTimeout(1200);
  R['mega-samepage-growth'] = await page.evaluate(() => ({ open: document.getElementById('wwd-growth').classList.contains('is-open'), megaHidden: document.getElementById('mega-services').hidden, top: Math.round(document.getElementById('wwd-growth').getBoundingClientRect().top) }));
  await page.screenshot({ path: `${OUT}/mega-samepage-growth-1440.png` });
  await ctx.close();
}
// ---- Drawer at 390 and 1024 (if burger shown)
for (const w of [390, 1024]) {
  const { ctx, page } = await mk(w, 844);
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  const burger = page.locator('[data-dialog-open="drawer"], button[aria-controls="drawer"], .hdr__menu, .burger').first();
  if (await burger.isVisible().catch(() => false)) {
    await burger.click(); await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/drawer-${w}.png` });
    R[`drawer-${w}`] = await page.evaluate(() => { const d = document.getElementById('drawer'); const sc = d.scrollHeight > d.clientHeight; return { open: d.open, focus: document.activeElement.textContent.trim().slice(0, 30), groups: [...d.querySelectorAll('[id^=drawer-grp]')].map((g) => g.id + ':' + g.tagName + ':' + (g.textContent.trim().slice(0, 40))), scrolls: sc, small: [...d.querySelectorAll('a,button,summary')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height < 24; }).map((e) => e.textContent.trim().slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().height)) }; });
    // expand first group
    const g = page.locator('#drawer summary, #drawer button[aria-expanded]').first();
    if (await g.count()) { await g.click(); await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}/drawer-${w}-group.png` }); }
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    R[`drawer-${w}-esc`] = await act(page);
  } else R[`drawer-${w}`] = 'no burger visible';
  await ctx.close();
}
// ---- Hero video
for (const [w, h, rm] of [[1440, 900, 'no-preference'], [1024, 768, 'no-preference'], [390, 844, 'no-preference'], [1440, 900, 'reduce']]) {
  const { ctx, page } = await mk(w, h, { reducedMotion: rm });
  const media = [];
  page.on('request', (r) => { if (/\/media\//.test(r.url())) media.push(r.url().split('/').pop()); });
  await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(3500);
  const info = await page.evaluate(() => {
    const v = document.querySelector('[data-hero-video]'); const b = document.querySelector('[data-hero-video-toggle]');
    const vr = v.getBoundingClientRect(); const cs = getComputedStyle(v);
    const copy = document.querySelector('.hero h1'); const cr = copy.getBoundingClientRect();
    const texts = [...document.querySelectorAll('.hero p, .hero h1, .hero .btn, .hero a')].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
    const textRight = Math.max(...texts.map((r) => r.right));
    const br = b.getBoundingClientRect();
    const btnOverlap = texts.some((r) => !(br.right < r.left || br.left > r.right || br.bottom < r.top || br.top > r.bottom));
    return { display: cs.display, opacity: cs.opacity, paused: v.paused, ready: v.classList.contains('is-ready'), poster: !!v.poster, src: v.currentSrc.split('/').pop(), vLeft: Math.round(vr.left), vW: Math.round(vr.width), textRight: Math.round(textRight), h1Right: Math.round(cr.right), btn: { hidden: b.hidden, label: b.getAttribute('aria-label'), w: Math.round(br.width), h: Math.round(br.height), x: Math.round(br.left), y: Math.round(br.top) }, btnOverlap };
  });
  info.media = media;
  if (!info.btn.hidden) {
    await page.locator('[data-hero-video-toggle]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    info.afterToggle = await page.evaluate(() => ({ paused: document.querySelector('[data-hero-video]').paused, label: document.querySelector('[data-hero-video-toggle]').getAttribute('aria-label') }));
    await page.screenshot({ path: `${OUT}/hero-${w}-${rm}-paused-focus.png` });
  }
  await page.screenshot({ path: `${OUT}/hero-${w}-${rm}.png` });
  R[`hero-${w}-${rm}`] = info;
  await ctx.close();
}
// ---- Case studies filter
for (const w of [1440, 390]) {
  const { ctx, page } = await mk(w, w === 390 ? 844 : 900);
  await page.goto(BASE + '/case-studies/', { waitUntil: 'networkidle' });
  R[`filter-${w}`] = await page.evaluate(() => { const ctrls = [...document.querySelectorAll('[data-filter] button, [data-filter] input, [data-filter] select, .filter button, .filter select, [role=radiogroup] *, fieldset input')].map((e) => e.tagName + ':' + (e.getAttribute('aria-pressed') || e.type || '') + ':' + (e.textContent || e.value || '').trim().slice(0, 25)); const live = [...document.querySelectorAll('[aria-live],[role=status]')].map((e) => e.className + ':' + e.textContent.trim().slice(0, 60)); return { ctrls: ctrls.slice(0, 30), live, cards: document.querySelectorAll('.case-card, [data-filter-item], .cases__grid > *').length }; });
  const sel = page.locator('select#service');
  if (await sel.count()) {
    const opt = await page.evaluate(() => document.querySelector('select#service').options[1].value); await sel.selectOption(opt); await page.waitForTimeout(600);
    R[`filter-${w}-after`] = await page.evaluate(() => ({ visible: [...document.querySelectorAll('[data-filter-item], .case-card, [data-case]')].filter((e) => e.offsetParent).length, live: [...document.querySelectorAll('[aria-live],[role=status]')].map((e) => e.textContent.trim().slice(0, 80)), focus: document.activeElement.textContent.trim().slice(0, 30), url: location.href }));
    await page.screenshot({ path: `${OUT}/cases-filter-${w}.png` });
  }
  await ctx.close();
}
// ---- How we work #team
for (const w of [1440, 390]) {
  const { ctx, page } = await mk(w, w === 390 ? 844 : 900);
  await page.goto(BASE + '/how-we-work/#team', { waitUntil: 'networkidle' }); await page.waitForTimeout(1000);
  R[`team-${w}`] = await page.evaluate(() => { const t = document.getElementById('team'); if (!t) return 'no #team'; const r = t.getBoundingClientRect(); const h = t.querySelector('h2,h3'); const hr = h && h.getBoundingClientRect(); return { top: Math.round(r.top), headTop: hr && Math.round(hr.top), head: h && h.textContent.trim(), hdr: Math.round(document.querySelector('.hdr').getBoundingClientRect().bottom) }; });
  await page.screenshot({ path: `${OUT}/team-deeplink-${w}.png` });
  await ctx.close();
}
// ---- Focus-obscured walk (Tab through page) at 1440 & 390, sticky header + sticky CTA; also with consent banner showing
const walkPages = ['/', '/what-we-do/', '/what-we-do/campaign-operations/', '/how-we-work/', '/case-studies/', '/contact/', '/rfp/', '/who-we-serve/pharmaceuticals/'];
R.walk = {};
for (const [w, h] of [[1440, 900], [390, 844]]) {
  for (const consent of [true, false]) {
    for (const path of consent ? walkPages : ['/', '/what-we-do/campaign-operations/']) {
      const { ctx, page } = await mk(w, h, { reducedMotion: 'reduce' }, consent);
      await page.goto(BASE + path, { waitUntil: 'networkidle' });
      const bad = []; let n = 0; let first = null;
      for (let i = 0; i < 260; i++) {
        await page.keyboard.press('Tab');
        await page.waitForTimeout(25);
        const r = await page.evaluate(() => {
          const a = document.activeElement; if (!a || a === document.body) return null;
          const ar = a.getBoundingClientRect();
          if (a.closest('.consent, .hdr, .sticky-cta, dialog')) return { key: a.outerHTML.slice(0, 60), skip: true };
          const obs = [];
          for (const sel of ['.hdr', '.sticky-cta', '.consent']) { const el = document.querySelector(sel); if (!el) continue; const cs = getComputedStyle(el); if (cs.display === 'none' || el.hidden) continue; const r = el.getBoundingClientRect(); if (r.bottom <= 0 || r.top >= innerHeight) continue; const ov = Math.max(0, Math.min(ar.bottom, r.bottom) - Math.max(ar.top, r.top)) * Math.max(0, Math.min(ar.right, r.right) - Math.max(ar.left, r.left)); const area = ar.width * ar.height || 1; if (ov / area > 0.5) obs.push(sel + ' ' + Math.round((ov / area) * 100) + '%'); }
          return { key: a.outerHTML.slice(0, 60), txt: (a.textContent || a.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40), top: Math.round(ar.top), bottom: Math.round(ar.bottom), obs };
        });
        if (!r) continue;
        if (first === r.key && i > 5) break; if (!first) first = r.key;
        n++;
        if (r.obs && r.obs.length) bad.push(r);
      }
      R.walk[`${w}-${consent ? 'consented' : 'banner'}-${path}`] = { n, bad: bad.slice(0, 8), nbad: bad.length };
      if (bad.length) await page.screenshot({ path: `${OUT}/focus-obscured-${w}-${consent ? 'c' : 'b'}-${path.replace(/\//g, '_')}.png` });
      await ctx.close();
    }
  }
}
await browser.close();
writeFileSync('docs/repositioning/review-ui/nav.json', JSON.stringify(R, null, 1));
console.log('done');
