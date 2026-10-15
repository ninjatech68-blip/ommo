// Offer panel interaction review on / and /what-we-do/ at 1440, 1024, 390.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:4173';
const OUT = 'docs/repositioning/review-ui/shots';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const R = {};
const VPS = { 1440: [1440, 900], 1024: [1024, 768], 390: [390, 844] };
async function ctxFor(vw, extra = {}) {
  const [w, h] = VPS[vw];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...extra });
  await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1' })); } catch (e) {} });
  return ctx;
}
const geom = () => {
  const row = document.querySelector('.offer__row');
  const items = [...row.querySelectorAll('.offer__item')];
  return {
    ready: row.hasAttribute('data-offer-ready'),
    row: row.getBoundingClientRect().toJSON(),
    items: items.map((it) => {
      const b = it.querySelector('.offer__trigger'); const l = it.querySelector('.offer__label'); const r = it.getBoundingClientRect();
      const cards = [...it.querySelectorAll('.offer-card')].map((c) => { const cr = c.getBoundingClientRect(); const t = c.querySelector('.offer-card__title'); const tl = Math.round(t.getBoundingClientRect().height / parseFloat(getComputedStyle(t).lineHeight)); return { cls: c.className, w: Math.round(cr.width), h: Math.round(cr.height), titleLines: tl, eyebrow: c.querySelector('.offer-card__eyebrow').textContent }; });
      const strip = it.querySelector('.offer__strip'); const sr = strip && strip.getBoundingClientRect();
      return { id: it.id, open: it.classList.contains('is-open'), w: Math.round(r.width), h: Math.round(r.height), expanded: b.getAttribute('aria-expanded'), disabled: b.getAttribute('aria-disabled'), hidden: document.getElementById(b.getAttribute('aria-controls')).hidden,
        label: l.textContent, labelClip: l.scrollHeight > l.clientHeight + 1 || l.scrollWidth > l.clientWidth + 1, labelSH: l.scrollHeight, labelCH: l.clientHeight, cards, strip: sr ? { w: Math.round(sr.width), h: Math.round(sr.height), disp: getComputedStyle(strip).display } : null,
        panelOverflow: (() => { const p = it.querySelector('.offer__panel'); return p.scrollHeight > p.clientHeight + 2; })() };
    }),
  };
};
for (const path of ['/', '/what-we-do/']) {
  const key = path === '/' ? 'home' : 'wwd';
  for (const vw of ['1440', '1024', '390']) {
    const ctx = await ctxFor(vw); const page = await ctx.newPage();
    await page.goto(BASE + path, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready);
    const r = (R[`${key}-${vw}`] = {});
    await page.locator('.offer__row').scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
    r.initial = await page.evaluate(geom);
    await page.locator('.offer__row').screenshot({ path: `${OUT}/offer-${key}-${vw}-g1.png` });
    // open each group by click, measure
    r.groups = [];
    for (let i = 1; i < 4; i++) {
      await page.locator('.offer__trigger').nth(i).click(); await page.waitForTimeout(800);
      const g = await page.evaluate(geom); r.groups.push(g.items[i]); r['hash' + i] = await page.evaluate(() => location.hash);
      await page.locator('.offer__row').screenshot({ path: `${OUT}/offer-${key}-${vw}-g${i + 1}.png` });
    }
    // motion sample (desktop)
    if (vw !== '390') {
      await page.locator('.offer__trigger').nth(0).click();
      const samples = [];
      for (let t = 0; t < 7; t++) { samples.push(await page.evaluate(() => Math.round(document.querySelectorAll('.offer__item')[0].getBoundingClientRect().width))); await page.waitForTimeout(90); }
      r.motion = samples;
      // card hover
    }
    // keyboard
    await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
    await page.locator('.offer__trigger').nth(0).focus();
    const kb = [];
    const act = async () => page.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); const cs = getComputedStyle(a); const hdr = document.querySelector('.site-header, header'); const hr = hdr ? hdr.getBoundingClientRect() : null; return { id: a.id || a.className, txt: (a.textContent || '').trim().slice(0, 40), outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, top: Math.round(r.top), bottom: Math.round(r.bottom), headerBottom: hr ? Math.round(hr.bottom) : null }; });
    kb.push(['focus0', await act()]);
    for (const k of ['ArrowRight', 'ArrowRight', 'End', 'Home', 'ArrowLeft', 'ArrowDown']) { await page.keyboard.press(k); kb.push([k, await act()]); }
    // ArrowDown from last moves to first; now Enter on index 0? we are at idx0. Move to idx2 and press Space
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space'); await page.waitForTimeout(700);
    kb.push(['Space', await act(), await page.evaluate(() => [...document.querySelectorAll('.offer__item')].findIndex((i) => i.classList.contains('is-open')))]);
    await page.screenshot({ path: `${OUT}/offer-${key}-${vw}-kbfocus.png` });
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
    kb.push(['Enter', await act(), await page.evaluate(() => [...document.querySelectorAll('.offer__item')].findIndex((i) => i.classList.contains('is-open')))]);
    // Tab sequence from open header
    const tabs = [];
    for (let t = 0; t < 7; t++) { await page.keyboard.press('Tab'); tabs.push(await act()); }
    await page.screenshot({ path: `${OUT}/offer-${key}-${vw}-tabcard.png` });
    kb.push(['tabs', tabs]);
    r.kb = kb;
    await ctx.close();
  }
  // deep link
  for (const vw of ['1440', '390']) {
    const ctx = await ctxFor(vw); const page = await ctx.newPage();
    const id = path === '/' ? 'home-growth' : 'wwd-growth';
    await page.goto(BASE + path + '#' + id, { waitUntil: 'networkidle' }); await page.waitForTimeout(900);
    R[`${key}-deeplink-${vw}`] = await page.evaluate((id) => { const it = document.getElementById(id); const r = it.getBoundingClientRect(); const hdr = document.querySelector('.site-header, header'); return { open: it.classList.contains('is-open'), top: Math.round(r.top), headerBottom: hdr ? Math.round(hdr.getBoundingClientRect().bottom) : null, scrollY: Math.round(scrollY) }; }, id);
    await page.screenshot({ path: `${OUT}/offer-${key}-deeplink-${vw}.png` });
    // hashchange
    await page.evaluate(() => { location.hash = location.hash.includes('home') ? 'home-operations' : 'wwd-operations'; }); await page.waitForTimeout(900);
    R[`${key}-hashchange-${vw}`] = await page.evaluate(() => [...document.querySelectorAll('.offer__item')].findIndex((i) => i.classList.contains('is-open')));
    await ctx.close();
  }
  // reduced motion
  {
    const ctx = await ctxFor('1440', { reducedMotion: 'reduce' }); const page = await ctx.newPage();
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await page.locator('.offer__row').scrollIntoViewIfNeeded();
    await page.locator('.offer__trigger').nth(2).click(); await page.waitForTimeout(40);
    R[`${key}-reduced`] = await page.evaluate(() => [...document.querySelectorAll('.offer__item')].map((i) => Math.round(i.getBoundingClientRect().width)));
    await ctx.close();
  }
  // no JS
  {
    const ctx = await ctxFor('1440', { javaScriptEnabled: false }); const page = await ctx.newPage();
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await page.locator('.offer__row').screenshot({ path: `${OUT}/offer-${key}-nojs-1440.png` });
    await ctx.close();
  }
  // load animation / CLS: record whether offer-in animation runs on load
  {
    const ctx = await ctxFor('1440'); const page = await ctx.newPage();
    await page.goto(BASE + path + (path === '/' ? '#home-growth' : '#wwd-growth'));
    R[`${key}-loadanim`] = await page.evaluate(() => new Promise((res) => setTimeout(() => res(document.getAnimations().filter((a) => a.animationName === 'offer-in').map((a) => a.playState)), 50)));
    await ctx.close();
  }
}
// aria snapshot of home offer
{
  const ctx = await ctxFor('1440'); const page = await ctx.newPage();
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  R.aria = await page.locator('.offer__row').ariaSnapshot();
  await ctx.close();
}
await browser.close();
writeFileSync('docs/repositioning/review-ui/offer.json', JSON.stringify(R, null, 1));
console.log('done');
