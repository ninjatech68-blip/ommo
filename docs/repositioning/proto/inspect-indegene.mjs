// Scratch: inspect the "What We Offer" section on indegene.com. Run from the project root:
//   node docs/repositioning/proto/inspect-indegene.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const OUT = 'docs/repositioning/proto/';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const results = {};
const findSection = () => {
  const h = [...document.querySelectorAll('h2')].find(e => /what we offer/i.test(e.textContent));
  return h && h.closest('section');
};
for (const w of [1440, 1024, 390]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w === 390 ? 844 : 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto('https://www.indegene.com/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(5000);
  const acc = page.locator('#onetrust-accept-btn-handler');
  if (await acc.count()) { await acc.click().catch(() => {}); await page.waitForTimeout(800); }
  await page.evaluate(`(${findSection})().scrollIntoView({block:'start'})`);
  await page.waitForTimeout(2500);
  // Let lazy images load
  await page.evaluate(`(${findSection})().querySelectorAll('img').forEach(i => { i.loading = 'eager'; })`);
  await page.waitForTimeout(2500);
  const data = await page.evaluate(`(() => {
    const sec = (${findSection})();
    const cs = (el, props) => { if (!el) return null; const s = getComputedStyle(el); const r = el.getBoundingClientRect(); const o = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; props.forEach(p => o[p] = s.getPropertyValue(p)); return o; };
    const q = s => sec.querySelector(s);
    const items = [...sec.querySelectorAll('.oap-item')].map(el => ({ cls: el.className, ...cs(el, ['background-color','border-radius','border','padding','flex','transition','box-shadow']) }));
    const triggers = [...sec.querySelectorAll('button, [role=tab], [aria-expanded]')].map(b => ({ tag: b.tagName, role: b.getAttribute('role'), text: b.textContent.trim().replace(/\\s+/g,' ').slice(0,80), expanded: b.getAttribute('aria-expanded'), controls: b.getAttribute('aria-controls'), label: b.getAttribute('aria-label'), id: b.id, tabindex: b.getAttribute('tabindex'), parent: b.parentElement.tagName + '.' + b.parentElement.className }));
    const regions = [...sec.querySelectorAll('[role=region],[role=tabpanel],[id]')].slice(0,20).map(r => ({ tag: r.tagName, id: r.id, role: r.getAttribute('role'), labelledby: r.getAttribute('aria-labelledby'), hidden: r.hidden, cls: r.className && r.className.baseVal === undefined ? r.className : '' }));
    return {
      section: cs(sec, ['padding','background-color','font-family']),
      heading: cs(q('h2'), ['font-family','font-size','font-weight','line-height','color','letter-spacing']),
      sub: cs(q('.oap-sub'), ['font-size','line-height','color','opacity']),
      row: cs(q('.oap-row'), ['display','gap','min-height','margin-top','flex-direction']),
      items,
      pill: cs(q('.oap-pill'), ['padding','gap','border-radius']),
      pillTitle: cs(q('.oap-pill-title'), ['font-family','font-size','font-weight','writing-mode','transform','color','letter-spacing']),
      chipClosed: cs(q('.oap-chip-closed'), ['width','height','border-radius','background-color','background-image','color','font-family','font-size','font-weight']),
      chipOpen: cs(q('.oap-chip-open'), ['width','height','border-radius','background-image','color','font-size','font-weight']),
      plus: cs(q('.oap-pill-plus'), ['color']),
      plusSvg: q('.oap-pill-plus') && q('.oap-pill-plus').innerHTML.slice(0,400),
      openHead: cs(q('.oap-open-head'), ['gap']),
      openTitle: cs(q('.oap-open-title'), ['font-family','font-size','font-weight','line-height','color','letter-spacing']),
      openDesc: cs(q('.oap-open-desc'), ['font-size','color','margin']),
      cards: cs(q('.oap-cards'), ['grid-template-columns','gap','margin-top']),
      card: cs(q('.oap-card'), ['min-height','border-radius','background-color','box-shadow','transition','padding']),
      cardBody: cs(q('.oap-card-body'), ['padding']),
      cardCat: cs(q('.oap-card-category'), ['font-family','font-size','font-weight','letter-spacing','color','text-transform']),
      cardTitle: cs(q('.oap-card-title'), ['font-family','font-size','font-weight','line-height','color']),
      cardArrow: cs(q('.oap-card-arrow'), ['top','right','color']),
      cardArrowSvg: q('.oap-card-arrow') && q('.oap-card-arrow').innerHTML.slice(0,400),
      media: cs(q('.oap-item-open img, .oap-media, .oap-panel-media, [class*=media] img'), ['border-radius','object-fit','height','aspect-ratio']),
      mediaHost: (() => { const i = q('.oap-item-open img:not(.oap-card-thumb)'); return i ? { cls: i.className, parent: i.parentElement.className, src: i.currentSrc, alt: i.alt, ...cs(i.parentElement, ['height','border-radius','margin-top','flex']) } : null; })(),
      triggers, regions,
      allCards: [...sec.querySelectorAll('.oap-item-open .oap-card')].map(c => ({ tag: c.tagName, href: c.getAttribute('href'), text: c.textContent.trim().replace(/\\s+/g,' ').slice(0,100) })),
      fonts: [...new Set([...sec.querySelectorAll('*')].map(e => getComputedStyle(e).fontFamily))].slice(0,6),
    };
  })()`);
  results[w] = data;
  const box = await page.evaluate(`(() => { const r = (${findSection})().getBoundingClientRect(); return { y: r.top + scrollY, h: r.height }; })()`);
  await page.screenshot({ path: OUT + `indegene-offer-${w}.png`, clip: { x: 0, y: box.y, width: w, height: Math.min(box.h, 2600) }, fullPage: true });
  if (w === 1440) {
    fs.writeFileSync(OUT + 'indegene-offer-source.html', await page.evaluate(`(${findSection})().outerHTML`));
    // Keyboard: tab into the section, record the focus order
    await page.evaluate(`(${findSection})().querySelector('h2').setAttribute('tabindex','-1')`);
    await page.evaluate(`(${findSection})().querySelector('h2').focus()`);
    const order = [];
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab');
      order.push(await page.evaluate(() => { const a = document.activeElement; return a.tagName + ' ' + (a.getAttribute('aria-expanded') ?? '') + ' ' + a.textContent.trim().replace(/\s+/g, ' ').slice(0, 50); }));
    }
    results.focusOrder = order;
    // Click the 2nd collapsed pill, sample the transition
    const pill = page.locator('.oap-item-closed .oap-trigger').first();
    const name = await pill.textContent();
    await pill.focus();
    await page.keyboard.press('Enter');
    const samples = [];
    for (let t = 0; t < 8; t++) { samples.push(await page.evaluate(`[...(${findSection})().querySelectorAll('.oap-item')].map(e => Math.round(e.getBoundingClientRect().width))`)); await page.waitForTimeout(100); }
    results.enterOpened = name.trim().replace(/\s+/g, ' ');
    results.transitionSamples = samples;
    results.afterEnter = await page.evaluate(() => ({ active: document.activeElement.tagName + ' ' + document.activeElement.className + ' ' + document.activeElement.textContent.trim().slice(0, 60), hash: location.hash }));
    results.triggersAfter = await page.evaluate(`[...(${findSection})().querySelectorAll('[aria-expanded]')].map(b => b.getAttribute('aria-expanded') + ' ' + b.textContent.trim().replace(/\\s+/g,' ').slice(0,40))`);
    // Arrow keys do anything?
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(300);
    results.afterArrow = await page.evaluate(() => document.activeElement.textContent.trim().replace(/\s+/g, ' ').slice(0, 60));
    await page.waitForTimeout(800);
    await page.screenshot({ path: OUT + 'indegene-offer-1440-panel2.png', clip: { x: 0, y: box.y, width: w, height: Math.min(box.h, 2600) }, fullPage: true });
    // hover a card
    const card = page.locator('.oap-item-open .oap-card').first();
    if (await card.count()) { await card.hover(); await page.waitForTimeout(500); results.cardHover = await page.evaluate(`(() => { const c = (${findSection})().querySelector('.oap-item-open .oap-card'); const s = getComputedStyle(c); return { transform: s.transform, shadow: s.boxShadow }; })()`); }
  }
  if (w === 390) {
    const t = page.locator('.oap-section [aria-expanded="false"]').first();
    if (await t.count()) {
      await t.click(); await page.waitForTimeout(1200);
      const box2 = await page.evaluate(`(() => { const r = (${findSection})().getBoundingClientRect(); return { y: r.top + scrollY, h: r.height }; })()`);
      await page.screenshot({ path: OUT + 'indegene-offer-390-open.png', clip: { x: 0, y: box2.y, width: w, height: Math.min(box2.h, 3000) }, fullPage: true });
      results.mobileAfterClick = await page.evaluate(`[...(${findSection})().querySelectorAll('[aria-expanded]')].map(b => b.getAttribute('aria-expanded') + ' ' + b.textContent.trim().replace(/\\s+/g,' ').slice(0,40))`);
      results.mobileItems = await page.evaluate(`[...(${findSection})().querySelectorAll('.oap-item')].map(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return { cls: e.className, w: Math.round(r.width), h: Math.round(r.height), bg: s.backgroundColor, radius: s.borderRadius }; })`);
      results.mobileHeader = await page.evaluate(`(() => { const p = (${findSection})().querySelector('.oap-item-closed .oap-pill, .oap-item-closed .oap-trigger'); const r = p.getBoundingClientRect(); const s = getComputedStyle(p); return { w: Math.round(r.width), h: Math.round(r.height), padding: s.padding, dir: s.flexDirection }; })()`);
      results.mobileTitle = await page.evaluate(`(() => { const p = (${findSection})().querySelector('.oap-item-closed .oap-pill-title'); const s = getComputedStyle(p); return { wm: s.writingMode, fs: s.fontSize, fw: s.fontWeight, transform: s.transform, overflow: s.textOverflow }; })()`);
    }
  }
  await ctx.close();
}
fs.writeFileSync(OUT + 'indegene-measurements.json', JSON.stringify(results, null, 2));
console.log('ok');
await browser.close();
