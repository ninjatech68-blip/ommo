import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const ROOT = 'C:/Users/Piyush.Sharma/Projects/oco-future-site';
const BASE = 'http://127.0.0.1:4173';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const log = []; const L = (...a) => { const s = a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '); log.push(s); console.log(s); };
const act = (p) => p.evaluate(() => { const e = document.activeElement; return e ? (e.tagName + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.split(' ')[0] : '') + ' "' + (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40) + '"') : 'none'; });
async function mk(vp, { consent = true, motion = 'reduce' } = {}) {
  const ctx = await b.newContext({ viewport: vp, reducedMotion: motion });
  if (consent) await ctx.addInitScript(() => localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: 't' })));
  return { ctx, page: await ctx.newPage() };
}
const safe = async (name, fn) => { try { await fn(); } catch (e) { L('ERROR in', name, e.message.split('\n')[0]); } };

// 1. Skip link + header mega menu at 1440
await safe('mega', async () => {
  const { ctx, page } = await mk({ width: 1440, height: 900 });
  await page.goto(BASE + '/'); await page.keyboard.press('Tab');
  L('1st tab:', await act(page), await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return 'top=' + Math.round(r.top); }));
  await page.keyboard.press('Enter'); L('after skip Enter:', await act(page));
  await page.goto(BASE + '/');
  for (let i = 0; i < 10; i++) { await page.keyboard.press('Tab'); const a = await act(page); L('tab', i + 1, a); if (a.includes('nav__btn')) break; }
  await page.keyboard.press('Enter');
  L('expanded after Enter:', await page.evaluate(() => document.activeElement.getAttribute('aria-expanded')), 'panel hidden:', await page.evaluate(() => document.getElementById(document.activeElement.getAttribute('aria-controls')).hidden));
  await page.keyboard.press('Tab'); L('tab into panel:', await act(page));
  await page.keyboard.press('Escape'); L('after Esc focus:', await act(page), 'expanded:', await page.evaluate(() => document.activeElement.getAttribute('aria-expanded')));
  await page.keyboard.press('Space'); L('Space opens:', await page.evaluate(() => document.activeElement.getAttribute('aria-expanded')));
  let n = 0; for (; n < 40; n++) { await page.keyboard.press('Tab'); const inPanel = await page.evaluate(() => !!document.activeElement.closest('.mega')); if (!inPanel) break; }
  L('mega panel tab stops:', n, 'then focus:', await act(page), 'all closed?', await page.evaluate(() => [...document.querySelectorAll('.mega')].every((m) => m.hidden)));
  await page.goto(BASE + '/'); await page.focus('.nav__btn'); await page.keyboard.press('ArrowRight'); L('ArrowRight on nav btn ->', await act(page));
  L('aria-current in header?', await page.evaluate(() => document.querySelectorAll('.hdr [aria-current]').length));
  await page.goto(BASE + '/how-we-work/'); L('how-we-work data-current btn:', await page.evaluate(() => { const x = document.querySelector('[data-current]'); return x ? x.outerHTML.slice(0, 160) : 'none'; }));
  await page.hover('.has-mega'); await page.waitForTimeout(400);
  L('hover open:', await page.evaluate(() => document.querySelector('.nav__btn').getAttribute('aria-expanded')));
  await page.keyboard.press('Escape'); L('Esc (focus elsewhere) closes hover menu:', await page.evaluate(() => document.querySelector('.nav__btn').getAttribute('aria-expanded')));
  await ctx.close();
});

// 2. Mobile drawer 390
await safe('drawer', async () => {
  const { ctx, page } = await mk({ width: 390, height: 844 });
  await page.goto(BASE + '/');
  await page.focus('.menu-btn'); await page.keyboard.press('Space'); await page.waitForTimeout(200);
  L('drawer open via Space:', await page.evaluate(() => document.getElementById('drawer').open), 'scrollY', await page.evaluate(() => scrollY));
  await page.evaluate(() => { document.getElementById('drawer').open && document.getElementById('drawer').close(); window.scrollTo(0, 0); });
  await page.focus('.menu-btn'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  L('drawer open via Enter:', await page.evaluate(() => document.getElementById('drawer').open), 'focus:', await act(page));
  const stops = []; for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); stops.push(await act(page)); } L('drawer tab order:', stops);
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  L('after Esc: open', await page.evaluate(() => document.getElementById('drawer').open), 'focus back:', await act(page));
  L('drawer metrics:', await page.evaluate(() => { const d = document.getElementById('drawer'); d.showModal(); d.querySelectorAll('details').forEach((x) => (x.open = true)); const f = d.querySelector('.drawer__foot').getBoundingClientRect(); d.scrollTop = d.scrollHeight; const items = [...d.querySelectorAll('.drawer__list a')]; const last = items[items.length - 1].getBoundingClientRect(); return { footTop: Math.round(f.top), lastLinkBottom: Math.round(last.bottom), bodyPadBottom: getComputedStyle(d.querySelector('.drawer__body')).paddingBottom }; }));
  await ctx.close();
});

// 3. Accordion + phase tabs on home
await safe('accordion', async () => {
  const { ctx, page } = await mk({ width: 1440, height: 900 });
  await page.goto(BASE + '/');
  await page.focus('.shifts details:nth-child(2) summary'); await page.keyboard.press('Enter');
  L('accordion after Enter on #2:', await page.evaluate(() => [...document.querySelectorAll('details.shift')].map((d) => d.open)));
  await page.keyboard.press('Space'); L('after Space on #2:', await page.evaluate(() => [...document.querySelectorAll('details.shift')].map((d) => d.open)));
  await page.focus('#ph-tab-plan'); await page.keyboard.press('ArrowRight');
  L('phase tab ArrowRight ->', await act(page), await page.evaluate(() => [...document.querySelectorAll('.phase-tabs__panel')].map((p) => p.hidden)));
  await page.keyboard.press('End'); L('End ->', await act(page)); await page.keyboard.press('Tab'); L('Tab from tab ->', await act(page));
  L('phase tab sizes:', await page.evaluate(() => [...document.querySelectorAll('.phase-tabs__tab')].map((t) => { const r = t.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); })));
  L('selected tab indicator:', await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.phase-tabs__tab[aria-selected=true]')); const u = getComputedStyle(document.querySelector('.phase-tabs__tab[aria-selected=false]')); return { sel: [s.color, s.backgroundColor, s.borderBottomColor, s.borderBottomWidth, s.boxShadow], un: [u.color, u.backgroundColor, u.borderBottomColor] }; }));
  await ctx.close();
});

// 4. how-we-work explorer + workflow tabs, motion allowed
await safe('xp', async () => {
  const { ctx, page } = await mk({ width: 1440, height: 900 }, { motion: 'no-preference' });
  await page.goto(BASE + '/how-we-work/'); await page.waitForTimeout(800);
  L('xp animated?', await page.evaluate(() => document.querySelector('[data-xp]').classList.contains('is-animated')));
  await page.focus('.xp__parts a'); await page.waitForTimeout(800);
  L('xp part focus', await page.evaluate(() => { const el = document.activeElement; const r = el.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { top: Math.round(r.top), h: Math.round(r.height), hit: !!t && (t === el || el.contains(t)), hitEl: t && String(t.className).slice(0, 30) }; }));
  await page.keyboard.press('Enter'); await page.waitForTimeout(1200);
  L('xp link Enter -> url', page.url(), 'focus', await act(page), 'selected tab', await page.evaluate(() => [...document.querySelectorAll('[role=tab][aria-selected=true]')].map((t) => t.id)));
  const t = await page.$('[role=tablist][aria-label="Campaign lifecycle stages"] [role=tab]'); await t.focus(); await page.keyboard.press('ArrowRight'); L('wf ArrowRight ->', await act(page));
  L('wf__layers text (aria-hidden):', await page.evaluate(() => (document.querySelector('.wf__layers') || {}).innerText?.slice(0, 300)));
  L('wf tab accessible names:', await page.evaluate(() => [...document.querySelectorAll('.wf__node')].slice(0, 3).map((x) => x.textContent.trim().replace(/\s+/g, ' '))));
  await ctx.close();
});

// 5. Forms
for (const path of ['/contact/', '/rfp/', '/trust/']) {
  await safe('form ' + path, async () => {
    const { ctx, page } = await mk({ width: 1440, height: 900 });
    await page.goto(BASE + path);
    await page.click('main [data-lead-form] button[type=submit]'); await page.waitForTimeout(200);
    L(path, 'after empty submit focus:', await act(page));
    L(path, 'summary:', await page.evaluate(() => { const s = document.querySelector('main [data-lead-form] .form__summary'); return { role: s.getAttribute('role'), labelled: s.getAttribute('aria-labelledby'), items: [...s.querySelectorAll('li')].map((l) => l.textContent) }; }));
    L(path, 'invalid fields:', await page.evaluate(() => [...document.querySelectorAll('main [data-lead-form] [aria-invalid=true]')].slice(0, 30).map((e) => e.name + '(' + e.type + ') desc="' + (e.getAttribute('aria-describedby') || '').split(' ').map((id) => document.getElementById(id)?.textContent).join('|') + '" req=' + e.required)));
    L(path, 'fields:', await page.evaluate(() => [...document.querySelectorAll('main [data-lead-form] input:not([type=hidden]), main [data-lead-form] select, main [data-lead-form] textarea')].filter((e) => e.type !== 'radio' && e.type !== 'checkbox' && e.name !== 'website').map((e) => e.name + ':' + (e.labels[0]?.textContent.trim().slice(0, 30)) + ':ac=' + e.autocomplete + ':req=' + e.required)));
    L(path, 'input border:', await page.evaluate(() => { const e = document.querySelector('main [data-lead-form] input[type=email]'); const s = getComputedStyle(e); return s.borderTopColor + ' ' + s.borderTopWidth + ' bg ' + s.backgroundColor; }));
    L(path, 'select border:', await page.evaluate(() => { const e = document.querySelector('main [data-lead-form] select'); if (!e) return 'none'; const s = getComputedStyle(e); return s.borderTopColor; }));
    L(path, 'required-field legend/instructions present?', await page.evaluate(() => /required|optional/i.test(document.querySelector('main [data-lead-form]').parentElement.innerText.slice(0, 600)) ? 'mentions optional/required' : 'no'));
    L(path, 'honeypot', await page.evaluate(() => { const h = document.querySelector('main .hp'); const r = h.getBoundingClientRect(); const s = getComputedStyle(h); return { pos: s.position, left: Math.round(r.left), vis: h.checkVisibility(), w: Math.round(r.width) }; }));
    if (path === '/contact/') {
      await page.focus('input[name=topic]'); await page.keyboard.press('ArrowRight');
      L('pill ArrowRight checked:', await page.evaluate(() => document.querySelector('input[name=topic]:checked')?.value), 'focus', await act(page));
      L('pill focus ring:', await page.evaluate(() => { const c = document.activeElement.closest('.choice'); const s = getComputedStyle(c); return s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor; }));
      L('pill unselected border/text:', await page.evaluate(() => { const c = [...document.querySelectorAll('.choice-grid--pills .choice')].find((x) => !x.querySelector('input').checked); const s = getComputedStyle(c); return s.borderTopColor + ' text ' + s.color; }));
      L('pill sizes:', await page.evaluate(() => [...document.querySelectorAll('.choice-grid--pills .choice')].slice(0, 3).map((c) => { const r = c.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); })));
      L('radio fieldset error assoc:', await page.evaluate(() => { const fs = document.querySelector('main fieldset'); return 'fieldset desc=' + fs.getAttribute('aria-describedby') + ' | input desc=' + fs.querySelector('input').getAttribute('aria-describedby'); }));
      // fill and simulate server 200
      await page.route('**/api/leads', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, reference: 'X1' }) }));
      await page.fill('#expert-fullName', 'Ann Tester'); await page.fill('#expert-email', 'ann@acme-pharma.com'); await page.fill('#expert-company', 'Acme'); await page.selectOption('#expert-role', 'director'); await page.check('#expert-privacy');
      await page.click('main [data-lead-form] button[type=submit]'); await page.waitForTimeout(500);
      L('after success focus:', await act(page), 'form still visible?', await page.evaluate(() => { const f = document.querySelector('main [data-lead-form] .form__grid'); return f.checkVisibility(); }));
    }
    await ctx.close();
  });
}

// 6. Consent banner
for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  await safe('consent ' + vp.width, async () => {
    const { ctx, page } = await mk(vp, { consent: false });
    await page.goto(BASE + '/');
    L(vp.width, 'consent visible:', await page.evaluate(() => !document.querySelector('[data-consent]').hidden), 'rect', await page.evaluate(() => { const r = document.querySelector('.consent__inner').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height), Math.round(r.width)]; }));
    let idx = -1; for (let i = 0; i < 150; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => !!document.activeElement.closest('[data-consent]'))) { idx = i + 1; break; } }
    L(vp.width, 'tabs to reach consent:', idx);
    await page.goto(BASE + '/case-studies/'); const cov = [];
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab');
      const c = await page.evaluate(() => { const el = document.activeElement; const r = el.getBoundingClientRect(); if (!r.width) return null; const pts = [[r.left + 3, r.top + 3], [r.right - 3, r.bottom - 3], [r.left + r.width / 2, r.top + r.height / 2], [r.right - 3, r.top + 3], [r.left + 3, r.bottom - 3]]; let covered = 0, by = ''; for (const [x, y] of pts) { if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) { covered++; by = 'offscreen'; continue; } const t = document.elementFromPoint(x, y); if (t && !el.contains(t) && !t.contains(el)) { const k = t.closest('.hdr,.consent,.sticky-cta,.review-bar,.jump'); if (k) { covered++; by = String(k.className).slice(0, 25); } } } return covered >= 5 ? { el: el.textContent.trim().slice(0, 30), by } : null; });
      if (c) cov.push(c);
    }
    L(vp.width, 'fully obscured focus (consent shown):', cov.slice(0, 10), 'count', cov.length);
    await ctx.close();
  });
}

// 6b. obscured by sticky header/CTA/review bar without consent at 390
await safe('obscured', async () => {
  const { ctx, page } = await mk({ width: 390, height: 844 });
  for (const path of ['/what-we-do/campaign-operations/', '/rfp/', '/trust/', '/case-studies/outcomes/']) {
    await page.goto(BASE + path); const cov = [];
    for (let i = 0; i < 90; i++) {
      await page.keyboard.press('Tab');
      const c = await page.evaluate(() => { const el = document.activeElement; const r = el.getBoundingClientRect(); if (!r.width) return null; const pts = [[r.left + 3, r.top + 3], [r.right - 3, r.bottom - 3], [r.left + r.width / 2, r.top + r.height / 2], [r.right - 3, r.top + 3], [r.left + 3, r.bottom - 3]]; let covered = 0, by = ''; for (const [x, y] of pts) { if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) { covered++; by = 'offscreen'; continue; } const t = document.elementFromPoint(x, y); if (t && !el.contains(t) && !t.contains(el)) { const k = t.closest('.hdr,.sticky-cta,.review-bar,.jump'); if (k) { covered++; by = String(k.className).slice(0, 25); } } } return covered >= 5 ? { el: el.textContent.trim().slice(0, 30), by } : null; });
      if (c) cov.push(c);
    }
    L(390, path, 'fully obscured focus:', cov.slice(0, 8), 'count', cov.length);
  }
  await ctx.close();
});

// 7. Reflow 320 + text spacing
await safe('reflow', async () => {
  const { ctx, page } = await mk({ width: 320, height: 640 });
  const sm = readFileSync(ROOT + '/dist/sitemap.xml', 'utf8'); const paths = [...sm.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]).concat(['/thanks/']);
  const of = [], ts = [];
  for (const p of paths) {
    await page.goto(BASE + p);
    const o = await page.evaluate(() => { const w = document.documentElement.scrollWidth - innerWidth; const wide = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && e.checkVisibility() && !e.closest('.table-wrap,.smx-wrap,.badges-wrap,[role=region],.visually-hidden,.bp__text,dialog,.mega,.hp,.skip'); }).slice(0, 3).map((e) => e.tagName + '.' + String(e.className).split(' ')[0] + ' r=' + Math.round(e.getBoundingClientRect().right)); return { w, wide }; });
    if (o.w > 0 || o.wide.length) of.push({ p, ...o });
    await page.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}' });
    await page.waitForTimeout(50);
    const t = await page.evaluate(() => { const out = []; for (const e of document.querySelectorAll('main *, header *')) { if (!e.checkVisibility() || e.closest('.visually-hidden,.bp__text,svg,.hp')) continue; const s = getComputedStyle(e); if ((s.overflowX === 'hidden' || s.overflowY === 'hidden' || s.overflow === 'clip' || s.textOverflow === 'ellipsis') && (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2) && e.textContent.trim()) out.push(e.tagName + '.' + String(e.className).split(' ')[0] + ' sh' + e.scrollHeight + '/ch' + e.clientHeight + ' sw' + e.scrollWidth + '/cw' + e.clientWidth); } return { doc: document.documentElement.scrollWidth - innerWidth, clip: [...new Set(out)].slice(0, 5) }; });
    if (t.doc > 0 || t.clip.length) ts.push({ p, ...t });
  }
  L('REFLOW 320 issues:', of); L('TEXT SPACING issues:', ts);
  await ctx.close();
});

// 8. Reduced motion
await safe('rm', async () => {
  const { ctx, page } = await mk({ width: 1440, height: 900 }, { motion: 'reduce' });
  await page.goto(BASE + '/how-we-work/'); await page.waitForTimeout(500);
  L('RM: html scroll-behavior', await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'xp animated', await page.evaluate(() => document.querySelector('[data-xp]').classList.contains('is-animated')), 'bp armed', await page.evaluate(() => document.querySelectorAll('.bp-armed').length));
  await page.goto(BASE + '/'); L('RM home anims:', await page.evaluate(() => document.getAnimations().length));
  const { ctx: c2, page: p2 } = await mk({ width: 1440, height: 900 }, { motion: 'no-preference' });
  await p2.goto(BASE + '/'); await p2.waitForTimeout(1500);
  L('no-pref home infinite anims:', await p2.evaluate(() => document.getAnimations().filter((a) => a.effect?.getTiming().iterations === Infinity).map((a) => String(a.effect.target.className).slice(0, 30) + ':' + a.animationName)));
  await c2.close(); await ctx.close();
});

// 9. 404 + thanks
await safe('404', async () => {
  const { ctx, page } = await mk({ width: 1440, height: 900 });
  await page.goto(BASE + '/nope-404/'); L('404 title:', await page.title(), 'h:', await page.evaluate(() => [...document.querySelectorAll('main h1,main h2,main h3')].map((h) => h.tagName + ':' + h.textContent.trim().slice(0, 30))));
  await page.goto(BASE + '/thanks/'); L('thanks title:', await page.title(), await page.evaluate(() => document.querySelector('main').innerText.slice(0, 200)));
  await ctx.close();
});
writeFileSync(ROOT + '/docs/product-review/a11y/keyboard-results.txt', log.join('\n'));
await b.close();
