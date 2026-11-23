// Inventory of the rollout's visuals: SVG semantics, desktop/mobile exposure, effective SVG label size, reflow.
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
const BASE = 'http://127.0.0.1:4190';
const PAGES = (process.env.PAGES || '/,/how-we-work/,/what-we-do/campaign-operations/,/what-we-do/marketing-operations/,/what-we-do/omnichannel-strategy-orchestration/,/what-we-do/omnichannel-activation/,/what-we-do/media-planning-operations/,/what-we-do/lifecycle-optimization/,/ai/,/eventops/,/case-studies/,/case-studies/urology-whitespace-primary-care/,/case-studies/restless-legs-syndrome-mature-brand/,/who-we-serve/pharmaceuticals/').split(',');
const WIDTHS = (process.env.WIDTHS || '1440,1100,390,320').split(',').map(Number);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--explicitly-allowed-ports=4190'] });
const out = [];
mkdirSync('docs/council-2026-11/scripts/out/aria', { recursive: true });
for (const w of WIDTHS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  for (const p of PAGES) {
    await page.goto(BASE + p, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const vis = (el) => { const cs = getComputedStyle(el); const b = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && b.width > 0 && b.height > 0 && !el.closest('[hidden]'); };
      const hiddenAnc = (el) => { for (let e = el; e; e = e.parentElement) { if (e.getAttribute && e.getAttribute('aria-hidden') === 'true') return true; if (getComputedStyle(e).display === 'none') return true; } return false; };
      const svgs = [...document.querySelectorAll('main svg')].filter((s) => !s.classList.contains('icon') && !s.closest('svg.icon') && !s.classList.contains('bars__track') && s.parentElement.closest('svg') === null);
      const items = svgs.map((s) => {
        const visible = vis(s);
        const exposed = !hiddenAnc(s);
        let minFs = null, minCls = '';
        if (visible) { for (const t of s.querySelectorAll('text')) { const fs = parseFloat(getComputedStyle(t).fontSize); const m = t.getScreenCTM(); if (!m) continue; const eff = fs * Math.hypot(m.a, m.b); if (minFs === null || eff < minFs) { minFs = eff; minCls = t.getAttribute('class') + ' "' + t.textContent.slice(0, 30) + '"'; } } }
        return { cls: s.getAttribute('class'), role: s.getAttribute('role'), ariaHidden: s.getAttribute('aria-hidden'), labelledby: s.getAttribute('aria-labelledby'), hasTitle: !!s.querySelector(':scope > title'), hasDesc: !!s.querySelector(':scope > desc'), visible, exposed, w: Math.round(s.getBoundingClientRect().width), minFs: minFs && +minFs.toFixed(1), minCls };
      });
      const exposedHiddenVisual = items.filter((i) => i.exposed && !i.visible && i.role === 'img');
      const imgs = [...document.querySelectorAll('main [role=img]')].map((e) => ({ tag: e.tagName, cls: e.getAttribute('class'), vis: vis(e), exposed: !hiddenAnc(e), name: (e.getAttribute('aria-label') || (e.getAttribute('aria-labelledby') || '').split(' ').map((id) => document.getElementById(id)?.textContent || '').join(' | ')).slice(0, 400) }));
      const figs = [...document.querySelectorAll('main figure')].map((f) => ({ cls: f.getAttribute('class'), cap: !!f.querySelector('figcaption'), text: !!f.querySelector('.bp__text'), textVisible: f.querySelector('.bp__text') ? f.querySelector('.bp__text').getBoundingClientRect().width > 2 : null }));
      return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, items, imgs, figs, exposedHiddenVisual: exposedHiddenVisual.length };
    });
    let snap = '';
    try { snap = await page.locator('main').ariaSnapshot({ timeout: 10000 }); } catch (e) { snap = 'ERR ' + e.message; }
    writeFileSync(`docs/council-2026-11/scripts/out/aria/${p.replace(/\//g, '_') || 'home'}-${w}.yml`, snap);
    out.push({ p, w, ...r, ariaImg: (snap.match(/- img/g) || []).length, ariaLen: snap.length });
    console.log(w, p, 'sw', r.sw, '/', r.cw, 'svgs', r.items.length, 'visible', r.items.filter(i => i.visible).length, 'exposedImg', r.imgs.filter(i => i.exposed).length, 'visImg', r.imgs.filter(i => i.vis).length, 'minFs', Math.min(...r.items.filter(i => i.minFs).map(i => i.minFs)), 'ariaImg', (snap.match(/- img/g) || []).length);
  }
  await ctx.close();
}
writeFileSync('docs/council-2026-11/scripts/out/visuals.json', JSON.stringify(out, null, 1));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
