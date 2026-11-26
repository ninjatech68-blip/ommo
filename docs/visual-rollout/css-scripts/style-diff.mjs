// CSS consolidation (Nov 2026): computed-style regression check. Extends docs/final-round/squad-a-scripts/style-diff.mjs.
// Loads every page of two builds of the same markup (A = before, B = after) and compares getComputedStyle of
// html, body and every element in it, plus each element's ::before/::after (all longhands, custom properties excluded).
// Runs: every page at 1440x900 and 390x844 with reduced motion (settled, static); a page subset at 1100, 900 and 600
// (in-between breakpoints); interaction states (mega menu open, header scrolled, all <details> open, invalid form,
// keyboard focus); motion on, mid-way through the offer track and the How we work drawing; print and forced colors.
//   node style-diff.mjs <baseA> <baseB> [--quick] [path...]
// Exit code 1 when anything differs.
import { chromium } from 'playwright-core';
const argv = process.argv.slice(2);
const QUICK = argv.includes('--quick');
const [A, B, ...rest] = argv.filter((a) => a !== '--quick');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await chromium.launch({ executablePath: CHROME });

// Every page of the build, from the A sitemap-independent page list (fetch the home page links + known roots).
async function allPaths() {
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  const seen = new Set(['/', '/404.html', '/thanks/', '/rfp/', '/partner-access/', '/cookies/', '/trust/']);
  const queue = ['/', '/case-studies/', '/what-we-do/', '/who-we-serve/'];
  while (queue.length) {
    const p = queue.shift();
    await page.goto(A + p, { waitUntil: 'domcontentloaded' });
    const links = await page.evaluate(() => [...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href').split('#')[0].split('?')[0]));
    for (const l of links) if (l && !seen.has(l) && (l.endsWith('/') || l.endsWith('.html')) && !l.startsWith('/assets') && !l.startsWith('/admin') && !l.startsWith('/api')) { seen.add(l); queue.push(l); }
  }
  await ctx.close();
  return [...seen].sort();
}
const PATHS = rest.length ? rest : await allPaths();
const SUBSET = ['/', '/how-we-work/', '/what-we-do/', '/what-we-do/campaign-operations/', '/case-studies/oncology-co-commercialized-launch/', '/case-studies/', '/eventops/', '/ai/', '/who-we-serve/pharmaceuticals/', '/about/', '/contact/', '/rfp/'];

const SNAP = (motion) => {
  const out = [];
  const all = [document.documentElement, document.body, ...document.body.querySelectorAll('*')];
  const props = [...getComputedStyle(document.body)].filter((p) => !p.startsWith('--'));
  const ser = (cs) => props.map((p) => { const v = cs.getPropertyValue(p); return motion ? v.replace(/-?\d+\.\d+/g, (x) => String(Math.round(+x))) : v; }).join('|');
  all.forEach((el, i) => {
    // Motion runs: the video and its poster (which fades out once the video happens to start playing) are skipped.
    if (motion && (el.tagName === 'VIDEO' || el.classList.contains('hero__poster'))) return;
    const key = i + ':' + el.tagName + (el.id ? '#' + el.id : '') + '.' + (typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
    // A pseudo-element without content does not render: record only that (a lost content rule still shows up).
    const ps = (w) => { const cs = getComputedStyle(el, w); const c = cs.getPropertyValue('content'); return c === 'none' || c === 'normal' ? 'content:' + c : ser(cs); };
    out.push([key, ser(getComputedStyle(el)), ps('::before'), ps('::after')]);
  });
  // Keep the full strings in the page; send back only a hash per string (memory), details on request.
  window.__snap = { props, out };
  const h = (str) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (b >>> 0).toString(36) + (a >>> 0).toString(36); };
  return out.map((o) => [o[0], h(o[1]), h(o[2]), h(o[3])]);
};

const STATES = {
  async mega(page) { const b = await page.$('[data-mega]'); if (b) { await b.click(); await page.waitForTimeout(250); } },
  async scrolled(page) { await page.evaluate(() => scrollTo(0, 900)); await page.waitForTimeout(400); },
  async details(page) { await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.removeAttribute('name'); d.open = true; })); await page.waitForTimeout(250); },
  async invalid(page) { const b = await page.$('form[data-lead-form] button[type="submit"]'); if (b) { await b.click(); await page.waitForTimeout(400); } },
  async drawer(page) { const b = await page.$('.menu-btn'); if (b && await b.isVisible()) { await b.click(); await page.waitForTimeout(300); await page.evaluate(() => document.querySelectorAll('#drawer details').forEach((d) => { d.open = true; })); } },
  async focus(page) { await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(200); },
  async motion(page) {
    await page.evaluate(() => { const t = document.querySelector('[data-offer-track]') || document.querySelector('#assembly'); if (!t) return; const st = parseFloat(t.style.getPropertyValue('--offer-step')) || innerHeight * 0.8; scrollTo(0, t.getBoundingClientRect().top + scrollY - 85 + (t.matches('[data-offer-track]') ? 1.3 * st : 0.4 * 2.2 * innerHeight)); });
    await page.waitForTimeout(1200);
  },
};

const RUNS = [
  ...PATHS.flatMap((p) => [{ p, w: 1440, h: 900 }, { p, w: 390, h: 844 }]),
  ...(QUICK ? [] : SUBSET.flatMap((p) => [{ p, w: 1100, h: 800 }, { p, w: 900, h: 900 }, { p, w: 600, h: 900 }, { p, w: 1440, h: 620 }])),
  ...['/', '/what-we-do/', '/how-we-work/'].flatMap((p) => [{ p, w: 1440, h: 900, state: 'mega' }, { p, w: 1440, h: 900, state: 'scrolled' }, { p, w: 390, h: 844, state: 'scrolled' }]),
  ...['/', '/how-we-work/', '/what-we-do/campaign-operations/', '/case-studies/oncology-co-commercialized-launch/', '/eventops/'].flatMap((p) => [{ p, w: 1440, h: 900, state: 'details' }, { p, w: 390, h: 844, state: 'details' }]),
  ...['/contact/', '/rfp/'].flatMap((p) => [{ p, w: 1440, h: 900, state: 'invalid' }, { p, w: 390, h: 844, state: 'invalid' }]),
  ...['/', '/contact/', '/case-studies/'].map((p) => ({ p, w: 390, h: 844, state: 'drawer' })), { p: '/', w: 900, h: 900, state: 'drawer' },
  { p: '/', w: 1440, h: 900, state: 'focus' }, { p: '/contact/', w: 390, h: 844, state: 'focus' },
  { p: '/', w: 1440, h: 900, motion: true, state: 'motion' }, { p: '/what-we-do/', w: 1440, h: 900, motion: true, state: 'motion' }, { p: '/how-we-work/', w: 1440, h: 900, motion: true, state: 'motion' },
  { p: '/', w: 1440, h: 900, motion: true }, { p: '/how-we-work/', w: 390, h: 844, motion: true },
  ...['/', '/case-studies/oncology-co-commercialized-launch/', '/what-we-do/campaign-operations/'].map((p) => ({ p, w: 1440, h: 900, media: 'print' })),
  ...['/', '/contact/'].map((p) => ({ p, w: 1440, h: 900, forced: true })),
].filter((r) => PATHS.includes(r.p) || rest.length === 0);

// Wait until the page stops changing: the consent banner's measured height (--consent-h, a ResizeObserver),
// scroll position, document height and the state classes the scripts toggle must hold for two checks in a row.
async function settle(page) {
  let last = null;
  for (let i = 0; i < 20; i++) {
    const fp = await page.evaluate(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res([
      document.documentElement.scrollHeight, scrollY, document.documentElement.getAttribute('style'), document.documentElement.className, getComputedStyle(document.body).paddingBottom,
      document.querySelectorAll('.is-open,.is-on,.is-in,.is-armed,.is-changing,.is-drawn,.is-animated,.is-visible,.is-ready').length,
    ].join('|'))))));
    if (fp === last) return;
    last = fp; await page.waitForTimeout(250);
  }
}
async function snap(base, r) {
  const ctx = await browser.newContext({ viewport: { width: r.w, height: r.h }, reducedMotion: r.motion ? 'no-preference' : 'reduce', forcedColors: r.forced ? 'active' : 'none' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(90000);
  if (r.media) await page.emulateMedia({ media: r.media });
  const res = await page.goto(base + r.p, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(350);
  if (r.state) await STATES[r.state](page);
  await settle(page);
  const out = await page.evaluate(SNAP, !!r.motion);
  return { ctx, page, out, status: res.status() };
}

let diffs = 0; let done = 0;
async function run(r) {
  const [a, b] = await Promise.all([snap(A, r), snap(B, r)]);
  try {
    const tag = `${r.p} ${r.w}x${r.h}${r.state ? ' ' + r.state : ''}${r.motion ? ' (motion)' : ''}${r.media ? ' ' + r.media : ''}${r.forced ? ' forced-colors' : ''}`;
    if (a.status !== b.status) { console.log(`${tag}: status ${a.status} vs ${b.status}`); diffs++; return; }
    if (a.out.length !== b.out.length) { console.log(`${tag}: element count ${a.out.length} vs ${b.out.length}`); diffs++; return; }
    let n = 0;
    for (let i = 0; i < a.out.length; i++) for (let k = 1; k <= 3; k++) {
      if (a.out[i][k] === b.out[i][k]) continue;
      if (n++ >= 6) continue;
      const get = (x) => x.page.evaluate(([i, k]) => [window.__snap.props, window.__snap.out[i][k]], [i, k]);
      const [[props, sa], [, sb]] = await Promise.all([get(a), get(b)]);
      if (!sa.includes('|') || !sb.includes('|')) { console.log(`${tag} ${a.out[i][0]}${k === 2 ? '::before' : '::after'}: ${sa.slice(0, 60)} -> ${sb.slice(0, 60)}`); continue; }
      const va = sa.split('|'), vb = sb.split('|');
      const changed = props.map((p, j) => (va[j] !== vb[j] ? `${p}: ${va[j]} -> ${vb[j]}` : null)).filter(Boolean);
      console.log(`${tag} ${a.out[i][0]}${k === 2 ? '::before' : k === 3 ? '::after' : ''}: ${changed.slice(0, 4).join('; ')}`);
    }
    if (n) { console.log(`${tag}: ${n} differing element styles`); diffs += n; }
  } finally {
    await a.ctx.close(); await b.ctx.close();
    done++; if (done % 20 === 0) console.error(`  ${done}/${RUNS.length} runs, ${diffs} differences so far`);
  }
}
const queue = [...RUNS]; const t0 = Date.now();
await Promise.all(Array.from({ length: Number(process.env.STYLE_DIFF_JOBS) || 3 }, async () => { while (queue.length) { const r = queue.shift(); try { await run(r).catch(() => run(r)).catch(() => run(r)); } catch (e) { console.log(`${r.p} ${r.w}: ERROR ${e.message.split(String.fromCharCode(10))[0]}`); diffs++; } } }));
console.log(`style-diff: ${RUNS.length} runs over ${PATHS.length} pages, ${diffs} differences (${Math.round((Date.now() - t0) / 1000)} s)`);
await browser.close();
process.exit(diffs ? 1 : 0);
