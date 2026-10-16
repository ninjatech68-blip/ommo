// Squad A: computed-style regression check for CSS refactors. Loads each page in two builds of the same
// markup (A = before the refactor, B = after) and compares getComputedStyle of every element and of its
// ::before/::after, at 1440x900 and 390x844 with reduced motion (static, settled), plus 1440 with motion
// mid-way through the offer tracks and the How we work drawing.
//   node style-diff.mjs <baseA> <baseB> [path...]
import { chromium } from 'playwright-core';
const [A, B, ...rest] = process.argv.slice(2);
const PATHS = rest.length ? rest : ['/', '/how-we-work/', '/what-we-do/', '/what-we-do/campaign-operations/', '/case-studies/oncology-co-commercialized-launch/', '/case-studies/', '/eventops/', '/ai/', '/who-we-serve/pharmaceuticals/', '/about/', '/contact/', '/trust/', '/cookies/', '/partner-access/', '/404.html'];
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const SNAP = (motion) => {
  const out = [];
  const all = document.querySelectorAll('body *');
  const props = [...getComputedStyle(document.body)].filter((p) => !p.startsWith('--'));
  // Motion runs: numbers rounded to whole px/units (sub-pixel scroll landing differs between loads); the video is skipped.
  const ser = (cs) => props.map((p) => { const v = cs.getPropertyValue(p); return motion ? v.replace(/-?\d+\.\d+/g, (x) => String(Math.round(+x))) : v; }).join('|');
  all.forEach((el, i) => {
    if (motion && el.tagName === 'VIDEO') return;
    const key = i + ':' + el.tagName + (el.id ? '#' + el.id : '') + '.' + (typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
    out.push([key, ser(getComputedStyle(el)), ser(getComputedStyle(el, '::before')), ser(getComputedStyle(el, '::after'))]);
  });
  return { props, out };
};
let diffs = 0;
const RUNS = [...PATHS.flatMap((p) => [[p, 1440, 900, false], [p, 390, 844, false]]), ['/', 1440, 900, true], ['/what-we-do/', 1440, 900, true]];
for (const [path, w, h, motion] of RUNS) {
  const snaps = [];
  for (const base of [A, B]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: motion ? 'no-preference' : 'reduce' });
    const page = await ctx.newPage();
    const r = await page.goto(base + path, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
    // Motion runs: scroll into the offer track (1.3 steps) or the drawing track (40%), then let it settle.
    if (motion) { await page.evaluate(() => { const t = document.querySelector('[data-offer-track]') || document.querySelector('#assembly'); const st = parseFloat(t.style.getPropertyValue('--offer-step')) || innerHeight * 0.8; scrollTo(0, t.getBoundingClientRect().top + scrollY - 85 + (t.matches('[data-offer-track]') ? 1.3 * st : 0.4 * 2.2 * innerHeight)); }); await page.waitForTimeout(900); }
    snaps.push(await page.evaluate(SNAP, motion));
    await ctx.close();
  }
  const [a, b] = snaps;
  const tag = `${path} ${w}${motion ? ' motion' : ''}`;
  if (a.out.length !== b.out.length) { console.log(`${tag}: element count ${a.out.length} vs ${b.out.length}`); diffs++; continue; }
  let n = 0;
  for (let i = 0; i < a.out.length; i++) for (let k = 1; k <= 3; k++) {
    if (a.out[i][k] === b.out[i][k]) continue;
    const va = a.out[i][k].split('|'), vb = b.out[i][k].split('|');
    const changed = a.props.map((p, j) => (va[j] !== vb[j] ? `${p}: ${va[j]} -> ${vb[j]}` : null)).filter(Boolean);
    if (n++ < 6) console.log(`${tag} ${a.out[i][0]}${k === 2 ? '::before' : k === 3 ? '::after' : ''}: ${changed.slice(0, 4).join('; ')}`);
  }
  if (n) { console.log(`${tag}: ${n} differing element styles`); diffs += n; }
}
console.log(`style-diff: ${diffs} differences`);
await browser.close();
