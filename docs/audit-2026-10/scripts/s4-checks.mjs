// Sprint 4 functional checks: drawer a11y, motion gating, deep links, consent bar size and 400% zoom flow.
//   BASE=http://127.0.0.1:4642 node docs/audit-2026-10/scripts/s4-checks.mjs
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://127.0.0.1:4642';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
let fails = 0;
const ok = (n, c, d = '') => { if (!c) fails++; console.log(`${c ? 'ok  ' : 'FAIL'} ${n}${d ? ' - ' + d : ''}`); };
const errs = [];
const mk = async (opts) => { const ctx = await b.newContext(opts); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); return { ctx, p }; };
const ver = (await (await fetch(BASE + '/')).text()).match(/data-consent-version="([^"]+)"/)[1];
const setDenied = (ctx) => ctx.addInitScript((v) => localStorage.setItem('oco-consent', JSON.stringify({ analytics: 'denied', version: v, at: new Date().toISOString() })), ver);

// ---- drawer
{
  const { ctx, p } = await mk({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await setDenied(ctx);
  await p.goto(BASE + '/case-studies/');
  await p.tap('.menu-btn'); await p.waitForTimeout(400);
  const s = await p.evaluate(() => { const d = document.getElementById('drawer'); return { open: d.open, vis: getComputedStyle(d).visibility, focusIn: d.contains(document.activeElement), mainInert: document.getElementById('main').inert, hdrInert: document.querySelector('.hdr').inert }; });
  ok('drawer opens, focus moves in, background inert', s.open && s.vis === 'visible' && s.focusIn && s.mainInert && s.hdrInert, JSON.stringify(s));
  let outside = 0;
  for (let i = 0; i < 25; i++) { await p.keyboard.press('Tab'); if (!(await p.evaluate(() => document.getElementById('drawer').contains(document.activeElement) || document.activeElement === document.body))) outside++; }
  ok('Tab never leaves the drawer (focus trap)', outside === 0, `${outside} stops outside`);
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  const c = await p.evaluate(() => { const d = document.getElementById('drawer'); return { open: d.open, vis: getComputedStyle(d).visibility, back: !!document.activeElement && document.activeElement.classList.contains('menu-btn'), mainInert: document.getElementById('main').inert }; });
  ok('Esc closes, focus returns to the menu button, background no longer inert', !c.open && c.vis === 'hidden' && c.back && !c.mainInert, JSON.stringify(c));
  await p.tap('.menu-btn'); await p.waitForTimeout(400);
  await p.click('#drawer [data-dialog-close]'); await p.waitForTimeout(300);
  ok('close button closes it', !(await p.evaluate(() => document.getElementById('drawer').open)));
  await ctx.close();
}
{
  // Tablet: the drawer is 440px wide, so there is a scrim to tap.
  const { ctx, p } = await mk({ viewport: { width: 834, height: 1112 }, hasTouch: true }); await setDenied(ctx);
  await p.goto(BASE + '/');
  await p.tap('.menu-btn'); await p.waitForTimeout(400);
  await p.mouse.click(100, 600); await p.waitForTimeout(400);
  ok('tablet: a click on the scrim outside the drawer closes it', !(await p.evaluate(() => document.getElementById('drawer').open)));
  await ctx.close();
}
// ---- motion gating on /how-we-work/
for (const [name, opts, want] of [
  ['desktop 1440', { viewport: { width: 1440, height: 900 } }, true],
  ['mobile 390', { viewport: { width: 390, height: 844 }, isMobile: true }, false],
  ['desktop, reduced motion', { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, false],
]) {
  const { ctx, p } = await mk(opts); await setDenied(ctx);
  const reqs = []; p.on('request', (r) => { if (/gsap|ScrollTrigger|explode/.test(r.url())) reqs.push(r.url()); });
  await p.goto(BASE + '/how-we-work/');
  const anim = await p.evaluate(() => !!window.gsap && document.querySelector('[data-xp]').classList.contains('is-animated'));
  ok(`/how-we-work/ ${name}: motion scripts ${want ? 'loaded and animating at load' : 'not downloaded'}`, want ? reqs.length === 3 && anim : reqs.length === 0 && !anim, `${reqs.length} requests, animated ${anim}`);
  await ctx.close();
}
// ---- deep links with late fonts (as tests/qa.mjs)
{
  const { ctx, p } = await mk({ viewport: { width: 1440, height: 900 } }); await setDenied(ctx);
  await ctx.route('**/*.woff2', async (r) => { await new Promise((k) => setTimeout(k, 2000)); await r.continue(); });
  for (const hash of ['#workflow', '#team']) {
    await p.goto(BASE + '/how-we-work/' + hash, { waitUntil: 'load' }); await p.waitForTimeout(1200);
    const r = await p.evaluate((hs) => { const t = document.getElementById(hs.slice(1)).getBoundingClientRect(); const hd = document.querySelector('.hdr').getBoundingClientRect(); const h2 = document.querySelector('#workflow h2').getBoundingClientRect(); const pin = document.querySelector('.xp__pin').getBoundingClientRect(); return { top: Math.round(t.top), hdr: Math.round(hd.bottom), covered: h2.bottom > hd.bottom && h2.top < innerHeight && pin.top < h2.bottom - 2 && pin.bottom > h2.top, sb: document.documentElement.style.scrollBehavior }; }, hash);
    ok(`deep link /how-we-work/${hash} lands clear of the drawing; smooth scroll off`, !r.covered && r.top >= r.hdr - 2 && r.top <= r.hdr + 140 && r.sb === 'auto', JSON.stringify(r));
  }
  await ctx.close();
}
// ---- consent bar size (first visit)
for (const [name, vp, max] of [['desktop 1366x768', { width: 1366, height: 768 }, 96], ['desktop 1920x1080', { width: 1920, height: 1080 }, 96], ['tablet 834x1112', { width: 834, height: 1112 }, 96], ['mobile 390x844', { width: 390, height: 844 }, 140], ['mobile 360x740', { width: 360, height: 740 }, 140]]) {
  const { ctx, p } = await mk({ viewport: vp, isMobile: vp.width < 500 });
  await p.goto(BASE + '/contact/'); await p.waitForTimeout(300);
  const r = await p.evaluate(() => { const c = document.querySelector('[data-consent]').getBoundingClientRect(); return { h: Math.round(c.height), pct: Math.round(c.height / innerHeight * 100), bottom: Math.round(c.bottom), vh: innerHeight }; });
  ok(`consent bar ${name} <= ${max}px, docked at the bottom`, r.h <= max && Math.abs(r.bottom - r.vh) <= 1, JSON.stringify(r));
  await ctx.close();
}
// ---- 400% zoom of 1366x768 = 342x192 CSS px: every Tab stop visible
{
  const { ctx, p } = await mk({ viewport: { width: 342, height: 192 } });
  await p.goto(BASE + '/what-we-do/');
  const pos = await p.evaluate(() => ({ consent: getComputedStyle(document.querySelector('[data-consent]')).position, hdr: getComputedStyle(document.querySelector('.hdr')).position }));
  let hidden = 0, n = 0; const where = [];
  for (let i = 0; i < 60; i++) {
    await p.keyboard.press('Tab'); await p.waitForTimeout(450); n++;
    // Hidden = covered by fixed or sticky chrome (header, consent bar, sticky CTA, jump bar) once scrolling has settled.
    const v = await p.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return true; const r = a.getBoundingClientRect(); if (!r.height) return true; const x = Math.min(innerWidth - 1, Math.max(0, r.left + Math.min(r.width, 20) / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + Math.min(r.height, 10) / 2)); const top = document.elementFromPoint(x, y); if (!top || a.contains(top) || top.contains(a)) return true; for (let e = top; e; e = e.parentElement) { const ps = getComputedStyle(e).position; if (ps === 'fixed' || ps === 'sticky') return (a.textContent || a.tagName).trim().slice(0, 30) + ' under ' + e.className; } return true; });
    if (v !== true) { hidden++; where.push(v); }
  }
  ok('400% zoom (342x192): banner and header in normal flow, no focus stop hidden', pos.consent === 'static' && pos.hdr === 'static' && hidden === 0, `${JSON.stringify(pos)} hidden ${hidden}/${n} ${where.slice(0, 4).join(' | ')}`);
  await ctx.close();
}
ok('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
await b.close();
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
