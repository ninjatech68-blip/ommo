// Targeted confirmations with settle time (smooth scroll, unobscure timers).
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:4173';
const OUT = 'docs/repositioning/review-ui/shots';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const R = {};
async function mk(w, h, consent = true, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...opts });
  if (consent) await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1' })); } catch (e) {} });
  return { ctx, page: await ctx.newPage() };
}
const pos = (page, sel) => page.evaluate((sel) => { const a = sel ? document.querySelector(sel) : document.activeElement; const r = a.getBoundingClientRect(); const c = document.querySelector('[data-consent]'); const cr = c && !c.hidden ? c.getBoundingClientRect() : null; const s = document.querySelector('.sticky-cta'); const sr = s ? s.getBoundingClientRect() : null; return { txt: (a.textContent || '').trim().slice(0, 30), top: Math.round(r.top), bottom: Math.round(r.bottom), consentTop: cr && Math.round(cr.top), stickyTop: sr && Math.round(sr.top), vh: innerHeight, hdr: Math.round(document.querySelector('.hdr').getBoundingClientRect().bottom) }; }, sel);

// 1. consent banner vs last footer links
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const { ctx, page } = await mk(w, h, false);
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  const sel = 'button[data-consent-open]';
  await page.locator(sel).focus(); await page.waitForTimeout(1200);
  R[`consent-footer-${w}`] = await pos(page);
  await page.screenshot({ path: `${OUT}/consent-obscures-footer-${w}.png` });
  await ctx.close();
}
// 2. stacked offer: open group 4 after group 3 at 390 with settle, focus position
for (const path of ['/what-we-do/', '/']) {
  const { ctx, page } = await mk(390, 844);
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  const t = page.locator('.offer__trigger');
  await t.nth(2).click(); await page.waitForTimeout(1000);
  await t.nth(3).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(1200);
  R[`stack-open4-${path}`] = await pos(page);
  await page.keyboard.press('Tab'); await page.waitForTimeout(900);
  R[`stack-open4-tab-${path}`] = await pos(page);
  await page.screenshot({ path: `${OUT}/offer-stacked-open4-${path === '/' ? 'home' : 'wwd'}-390.png` });
  // sticky CTA vs focused card lower down
  await ctx.close();
}
// 3. case filter via keyboard
{
  const { ctx, page } = await mk(1440, 900);
  await page.goto(BASE + '/case-studies/', { waitUntil: 'networkidle' });
  await page.locator('select#therapy').focus(); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(700);
  R.filterKb = await page.evaluate(() => ({ focus: document.activeElement.id, val: document.getElementById('therapy').value, status: document.querySelector('[data-results-count]').textContent.trim(), url: location.search }));
  // empty state
  R.filterOpts = await page.evaluate(() => [...document.querySelectorAll('.filters select')].map((s) => s.id + ':' + [...s.options].map((o) => o.textContent.trim() + (o.disabled ? '(disabled)' : '')).join('|'))); await page.evaluate(() => { for (const [id, i] of [['therapy', 1], ['stage', 3], ['industry', 3]]) { const s = document.getElementById(id); s.selectedIndex = i; s.dispatchEvent(new Event('change', { bubbles: true })); } }); await page.waitForTimeout(600);
  R.filterEmpty = await page.evaluate(() => ({ status: document.querySelector('[data-results-count]').textContent.trim(), visible: [...document.querySelectorAll('[data-case]')].filter((e) => e.offsetParent).length }));
  await page.screenshot({ path: `${OUT}/cases-filter-empty-1440.png`, fullPage: false });
  await ctx.close();
}
// 4. gradient-text / badge contrast: list elements with background-clip:text and their stops + nearest bg
for (const path of ['/', '/what-we-do/', '/what-we-do/campaign-operations/', '/how-we-work/', '/case-studies/', '/ai/', '/eventops/', '/about/']) {
  const { ctx, page } = await mk(1440, 900);
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  R[`grad-${path}`] = await page.evaluate(() => {
    const out = [];
    const bgOf = (el) => { while (el) { const cs = getComputedStyle(el); if (cs.backgroundImage !== 'none' && !cs.backgroundClip.includes('text')) return 'IMG:' + cs.backgroundImage.slice(0, 90); if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)') return cs.backgroundColor; el = el.parentElement; } return 'white'; };
    for (const el of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(el);
      if ((cs.backgroundClip || cs.webkitBackgroundClip || '').includes('text') || (cs.webkitBackgroundClip || '').includes('text')) {
        if (!el.getBoundingClientRect().width) continue;
        out.push({ cls: String(el.className).slice(0, 30), txt: el.textContent.trim().slice(0, 30), img: cs.backgroundImage.slice(0, 120), fs: cs.fontSize, fw: cs.fontWeight, bg: bgOf(el.parentElement) });
      }
    }
    // small badges/chips/pills
    const badges = [...document.querySelectorAll('.badge, .chip, .tag, [class*="badge"], [class*="chip"], .offer__num, .kicker, .eyebrow')].filter((e) => e.getBoundingClientRect().width).slice(0, 40).map((e) => { const cs = getComputedStyle(e); return { cls: String(e.className).slice(0, 30), txt: e.textContent.trim().slice(0, 20), color: cs.color, bg: cs.backgroundImage !== 'none' ? cs.backgroundImage.slice(0, 80) : cs.backgroundColor, par: bgOf(e.parentElement), fs: cs.fontSize }; });
    return { out, badges };
  });
  await ctx.close();
}
// 5. Offering template block inventory
const offs = ['campaign-operations', 'omnichannel-strategy-orchestration', 'omnichannel-activation', 'media-planning-operations', 'marketing-operations', 'lifecycle-optimization', 'ai-search-optimization'];
for (const o of [...offs.map((x) => '/what-we-do/' + x + '/'), '/eventops/', '/ai/']) {
  const { ctx, page } = await mk(1440, 900);
  await page.goto(BASE + o, { waitUntil: 'networkidle' });
  R[`tpl-${o}`] = await page.evaluate(() => {
    const main = document.querySelector('main');
    const secs = [...main.children].map((s) => { const r = s.getBoundingClientRect(); const cs = getComputedStyle(s); const h = s.querySelector('h1,h2'); return [s.tagName.toLowerCase() + '.' + String(s.className).split(' ').slice(0, 3).join('.'), Math.round(r.height), cs.backgroundColor === 'rgba(0, 0, 0, 0)' ? (cs.backgroundImage !== 'none' ? 'grad' : '-') : cs.backgroundColor, cs.paddingTop, h ? h.textContent.trim().slice(0, 40) : '']; });
    const svgs = [...main.querySelectorAll('svg')].filter((s) => s.getBoundingClientRect().width > 200).map((s) => (s.closest('figure,[class*=bp],[class*=draw]') || s).className.baseVal || String((s.closest('figure,[class*=bp],[class*=draw]') || s).className)).slice(0, 10);
    // orphans: last line of headings/paragraph with a single word
    const orphans = [];
    for (const el of main.querySelectorAll('h1,h2,h3,p.lede,.lede')) {
      const range = document.createRange(); range.selectNodeContents(el); const rects = [...range.getClientRects()];
      if (rects.length < 2) continue;
      const lastTop = Math.round(rects[rects.length - 1].top); const lastLine = rects.filter((r) => Math.round(r.top) === lastTop); const w = lastLine.reduce((a, r) => a + r.width, 0);
      const words = el.textContent.trim().split(/\s+/); if (w < 90 && words.length > 3) orphans.push(el.tagName + ': …' + words.slice(-2).join(' ') + ' (' + Math.round(w) + 'px)');
    }
    return { secs, bigSvgs: svgs, orphans, ph: [...main.querySelectorAll('[data-placeholder]')].map((p) => p.getAttribute('data-placeholder').slice(0, 50)) };
  });
  await ctx.close();
}
await browser.close();
writeFileSync('docs/repositioning/review-ui/checks.json', JSON.stringify(R, null, 1));
console.log('done');
