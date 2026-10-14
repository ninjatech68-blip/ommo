// Verify the offer prototype: layout at 1440/1024/390, keyboard, hash deep links, no-JS, reduced motion,
// CSP (site policy served as a header) and axe. Run from the project root:
//   node docs/repositioning/proto/verify-offer.mjs
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { CSP } from '../../../server/security-headers.mjs';

const DIR = 'docs/repositioning/proto';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(DIR, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(path.normalize(DIR)) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Content-Security-Policy': CSP });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const BASE = `http://127.0.0.1:${server.address().port}/offer.html`;
const axeSrc = fs.readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const report = { pass: [], fail: [] };
const check = (ok, msg) => (ok ? report.pass : report.fail).push(msg);

async function ctxPage(w, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w === 390 ? 844 : 900 }, bypassCSP: !!opts.bypassCSP, javaScriptEnabled: opts.js !== false, reducedMotion: opts.reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  return { ctx, page, errors };
}
const state = (page) => page.evaluate(() => [...document.querySelectorAll('.offer__item')].map((it) => {
  const b = it.querySelector('.offer__trigger'); const r = it.getBoundingClientRect(); const l = it.querySelector('.offer__label');
  const p = document.getElementById(b.getAttribute('aria-controls'));
  return { id: it.id, open: it.classList.contains('is-open'), expanded: b.getAttribute('aria-expanded'), disabled: b.getAttribute('aria-disabled'), hidden: p.hidden, w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y + scrollY),
    wm: getComputedStyle(l).writingMode, labelClipped: l.scrollHeight > l.clientHeight + 1 || l.scrollWidth > l.clientWidth + 1, bg: getComputedStyle(it).backgroundColor };
}));
const shot = async (page, file) => {
  const box = await page.evaluate(() => { const r = document.querySelector('.offer').getBoundingClientRect(); return { y: r.top + scrollY, h: r.height }; });
  await page.screenshot({ path: `${DIR}/${file}`, clip: { x: 0, y: box.y, width: page.viewportSize().width, height: box.h }, fullPage: true, animations: 'disabled' });
};

// ---- 1. CSP: real policy, no bypass. Any inline style/script would log a violation.
{
  const { ctx, page, errors } = await ctxPage(1440);
  await page.goto(BASE); await page.waitForTimeout(800);
  check(!errors.some((e) => /Content Security Policy|Refused/i.test(e)), `CSP: no violations under site policy (${errors.length} console errors)`);
  check(await page.evaluate(() => document.querySelector('[data-offer]').hasAttribute('data-offer-ready')), 'CSP: offer.js ran under site policy');
  await ctx.close();
}

// ---- 2. Layout + interaction at 1440 / 1024 / 390
for (const w of [1440, 1024, 390]) {
  const { ctx, page, errors } = await ctxPage(w);
  await page.goto(BASE); await page.waitForTimeout(900);
  let s = await state(page);
  report[`state-${w}`] = s;
  check(s.filter((x) => x.open).length === 1 && s[0].open, `${w}: exactly one group open (01) at load`);
  check(s.every((x) => x.expanded === String(x.open) && x.hidden === !x.open), `${w}: aria-expanded and hidden agree with the open state`);
  check(s[0].disabled === 'true' && s.slice(1).every((x) => x.disabled === null), `${w}: open header aria-disabled, others enabled`);
  if (w >= 1024) {
    const ys = new Set(s.map((x) => x.y));
    check(ys.size === 1, `${w}: panels sit in one row`);
    check(s.slice(1).every((x) => x.wm === 'vertical-rl'), `${w}: collapsed labels are rotated`);
    check(s.slice(1).every((x) => !x.labelClipped), `${w}: no rotated label is clipped`);
    check(s.slice(1).every((x) => x.w >= 72 && x.w <= 84), `${w}: collapsed panel width ${s[1].w}px within 72-84`);
    const strip = await page.evaluate(() => getComputedStyle(document.querySelector('.is-open .offer__strip')).display);
    check(w >= 1184 ? strip !== 'none' : strip === 'none', `${w}: image strip ${strip}`);
    const cols = await page.evaluate(() => getComputedStyle(document.querySelector('.is-open .offer__cards')).gridTemplateColumns.split(' ').length);
    check(cols === 2, `${w}: open panel shows 2-column card grid`);
  } else {
    check(s.every((x) => x.wm === 'horizontal-tb'), `${w}: stacked, header labels horizontal`);
    check(s.slice(1).every((x) => x.h >= 44 && x.h <= 80), `${w}: collapsed header rows ${s[1].h}px tall (>= 44 target)`);
    check(s.every((x) => x.w === s[0].w), `${w}: rows are full width`);
    const cols = await page.evaluate(() => getComputedStyle(document.querySelector('.is-open .offer__cards')).gridTemplateColumns.split(' ').length);
    check(cols === 1, `${w}: one card per row`);
  }
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${w}: no horizontal overflow`);
  await shot(page, `proto-offer-${w}.png`);

  // Keyboard: Tab from the lead paragraph into the component.
  await page.evaluate(() => { const p = document.querySelector('.offer__lead'); p.tabIndex = -1; p.focus(); });
  const order = [];
  for (let i = 0; i < 9; i++) { await page.keyboard.press('Tab'); order.push(await page.evaluate(() => { const a = document.activeElement; return (a.id || a.className) + ''; })); }
  report[`tab-${w}`] = order;
  check(order[0] === 'offer-strategy-btn' && order.slice(1, 5).every((o) => o === 'offer-card') && order[5] === 'offer-campaigns-btn' && order[7] === 'offer-delivery-btn', `${w}: Tab order = header 01, its 4 cards, headers 02-04, then out`);
  // Arrow keys move focus between headers only.
  await page.focus('#offer-campaigns-btn');
  await page.keyboard.press('ArrowRight');
  check(await page.evaluate(() => document.activeElement.id) === 'offer-growth-btn', `${w}: ArrowRight moves to next header`);
  await page.keyboard.press('End');
  check(await page.evaluate(() => document.activeElement.id) === 'offer-delivery-btn', `${w}: End moves to last header`);
  await page.keyboard.press('ArrowDown');
  check(await page.evaluate(() => document.activeElement.id) === 'offer-strategy-btn', `${w}: ArrowDown wraps to first header`);
  check((await state(page))[0].open, `${w}: arrow keys do not change the open group`);
  // Enter opens, focus stays on the same button.
  await page.focus('#offer-growth-btn');
  const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor; });
  check(/solid 3px/.test(ring), `${w}: visible focus ring on header (${ring})`);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);
  s = await state(page);
  check(s[2].open && s.filter((x) => x.open).length === 1, `${w}: Enter opens group 03 and closes 01`);
  check(await page.evaluate(() => document.activeElement.id) === 'offer-growth-btn', `${w}: focus stays on the activated header`);
  check(await page.evaluate(() => location.hash) === '#offer-growth', `${w}: URL hash updated (replaceState)`);
  if (w === 1440) await shot(page, `proto-offer-${w}-group03.png`);
  // Space on group 04
  await page.focus('#offer-delivery-btn'); await page.keyboard.press(' '); await page.waitForTimeout(700);
  check((await state(page))[3].open, `${w}: Space opens group 04`);
  // Activating the open header does nothing.
  await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  check((await state(page))[3].open, `${w}: Enter on the open header keeps it open`);
  // Mouse click
  await page.click('#offer-campaigns-btn'); await page.waitForTimeout(700);
  check((await state(page))[1].open, `${w}: click opens group 02`);
  if (w === 390) await shot(page, `proto-offer-390-group02.png`);
  if (w === 1024) await shot(page, `proto-offer-1024-group02.png`);
  const ev = await page.evaluate(() => window.__offerEvents);
  report[`events-${w}`] = ev;
  check(ev.length === 3 && ev[0].method === 'key' && ev[2].method === 'click' && ev[0].group === 'growth', `${w}: analytics offer_panel_open fired once per real open (key/key/click)`);

  // axe (inject with bypassCSP context)
  const ax = await browser.newContext({ viewport: { width: w, height: 900 }, bypassCSP: true });
  const ap = await ax.newPage(); await ap.goto(BASE); await ap.waitForTimeout(700);
  await ap.addScriptTag({ content: axeSrc });
  for (const label of ['initial', 'group04']) {
    if (label === 'group04') { await ap.click('#offer-delivery-btn'); await ap.waitForTimeout(800); }
    const r = await ap.evaluate(async () => { const res = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }); return res.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0].target}`); });
    report[`axe-${w}-${label}`] = r;
    check(r.length === 0, `${w}: axe ${label} ${r.length ? r.join('; ') : 'clean'}`);
  }
  await ax.close();
  check(errors.length === 0, `${w}: no console errors`);
  await ctx.close();
}

// ---- 3. Accessible names: the rotated label is the button name.
{
  const { ctx, page } = await ctxPage(1440);
  await page.goto(BASE); await page.waitForTimeout(600);
  const snap = await page.locator('.offer__row').ariaSnapshot();
  report.ariaSnapshot = snap;
  check(/button "Growth & optimization"/.test(snap) && /button "Campaign & media operations"/.test(snap), 'names: collapsed buttons are named by their rotated label');
  check(/heading "Strategy & orchestration" \[level=3\]/.test(snap), 'names: each header is an h3');
  check(/region "Strategy & orchestration"/.test(snap), 'names: open panel is a region named by its header');
  await ctx.close();
}

// ---- 4. Deep link
for (const w of [1440, 390]) {
  const { ctx, page } = await ctxPage(w);
  await page.goto(BASE + '#offer-delivery'); await page.waitForTimeout(900);
  const s = await state(page);
  const top = await page.evaluate(() => Math.round(document.getElementById('offer-delivery').getBoundingClientRect().top));
  check(s[3].open && s.filter((x) => x.open).length === 1, `${w}: #offer-delivery opens group 04 on load`);
  check(top >= 0 && top < 200, `${w}: deep-linked group scrolled into view (top ${top}px)`);
  await page.evaluate(() => { location.hash = '#offer-growth-panel'; }); await page.waitForTimeout(900);
  check((await state(page))[2].open, `${w}: hashchange to a panel id opens it`);
  await ctx.close();
}

// ---- 5. No JS: every group readable, stacked.
for (const w of [1440, 390]) {
  const { ctx, page } = await ctxPage(w, { js: false });
  await page.goto(BASE); await page.waitForTimeout(500);
  const s = await state(page);
  const vis = await page.evaluate(() => [...document.querySelectorAll('.offer-card')].filter((c) => c.getBoundingClientRect().height > 0).length);
  check(vis === 15 && s.every((x) => x.expanded === 'true' && !x.hidden), `no-JS ${w}: all 4 groups and 15 cards visible, aria-expanded true`);
  check(new Set(s.map((x) => x.x)).size === 1, `no-JS ${w}: stacked`);
  await shot(page, `proto-offer-nojs-${w}.png`);
  await ctx.close();
}

// ---- 6. Reduced motion: no flex transition, no fade.
{
  const { ctx, page } = await ctxPage(1440, { reduce: true });
  await page.goto(BASE); await page.waitForTimeout(500);
  await page.click('#offer-growth-btn');
  await page.waitForTimeout(40);
  const s = await state(page);
  check(s[2].w > 500, `reduced motion: panel at full width immediately (${s[2].w}px after 40ms)`);
  await ctx.close();
  const m = await ctxPage(1440);
  await m.page.goto(BASE); await m.page.waitForTimeout(500);
  await m.page.click('#offer-growth-btn');
  const samples = [];
  for (let i = 0; i < 7; i++) { samples.push((await state(m.page)).map((x) => x.w)); await m.page.waitForTimeout(90); }
  report.transitionSamples = samples;
  check(samples[0][2] < samples[6][2], 'motion allowed: width animates over ~520ms');
  await m.ctx.close();
}

fs.writeFileSync(`${DIR}/verify-offer-report.json`, JSON.stringify(report, null, 2));
console.log(`PASS ${report.pass.length}  FAIL ${report.fail.length}`);
report.fail.forEach((f) => console.log('FAIL', f));
await browser.close();
server.close();
