// Fix squad C handoff: the tests/qa.mjs changes that go with the offer map redesign.
// The old checks drive the pinned scroll accordion (pills, aria-expanded, ArrowDown between headers,
// scroll track geometry, reduced-motion click mode), which no longer exists. This script rewrites
// those blocks; the integrator owns tests/qa.mjs.
//   node docs/visual-rollout/fix-c-qa-patch.mjs [out=tests/qa.mjs]
// Squad C ran QA on a temporary copy written next to qa.mjs (tests/.qa-fixc-tmp.mjs, then deleted).
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = join(ROOT, 'tests', 'qa.mjs');
const OUT = join(ROOT, process.argv[2] || 'tests/qa.mjs');
let s = readFileSync(SRC, 'utf8');
const cut = (from, to, repl, incl = false) => {
  const a = s.indexOf(from); const b = s.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error(`marker not found: ${a < 0 ? from : to}`);
  s = s.slice(0, a) + repl + s.slice(b + (incl ? to.length : 0));
};

// 1. Accordion checks and deep links -> map checks (the no-JS block after them is kept as it is: the
//    map still has .offer__item / .offer__panel, all shown).
cut('  // Offer panels (What we offer): single-open accordion', '  {\n    // Without JavaScript every group is readable', `  // Offer map (What we do, fix round Nov 2026): every group is a visible lane, nothing to open.
  // Behaviour in depth (anchors, keyboard, clipping, 320 px, reduced motion): tests/offer-scroll-e2e.mjs.
  for (const [path, prefix] of [['/', 'home'], ['/what-we-do/', 'wwd']]) {
    await page.goto(BASE + path);
    await page.waitForSelector('[data-offer][data-offer-ready]');
    const lanes = await page.$$eval('[data-offer] .omap__lane', (ls) => ls.map((l) => ({ id: l.id, shown: l.getBoundingClientRect().height > 0 && getComputedStyle(l).visibility !== 'hidden' })));
    check(\`Offer map \${path}: four groups shown as lanes with ids \${prefix}-<group>\`, lanes.length === OFFER.groups.length && lanes.every((l, i) => l.shown && l.id === \`\${prefix}-\${OFFER.groups[i].id}\`), lanes.map((l) => l.id).join(' '));
    const cardHrefs = await page.$$eval('[data-offer] .offer-card', (as) => as.filter((a) => a.getBoundingClientRect().height > 0).map((a) => a.getAttribute('href')));
    check(\`Offer map \${path}: every offering is visible and linked and no retired page is\`, OFFERINGS.every((it) => cardHrefs.includes(it.href)) && !cardHrefs.some((h) => RETIRED.some((r) => h.includes(r))));
    const pinned = await page.$$eval('[data-offer], [data-offer] *', (els) => els.some((e) => ['sticky', 'fixed'].includes(getComputedStyle(e).position)));
    check(\`Offer map \${path}: no pinned scroll\`, !pinned);
  }
  {
    const inView = (pg, id) => pg.$eval('#' + id, (e) => { const r = e.getBoundingClientRect(); return e.matches(':target') && r.top >= 0 && r.top < innerHeight / 2; });
    await page.goto(BASE + '/what-we-do/#wwd-growth');
    await page.waitForSelector('[data-offer][data-offer-ready]');
    await page.waitForTimeout(800);   // smooth fragment scroll
    check('Deep link /what-we-do/#wwd-growth lands on Growth & Visibility', await inView(page, 'wwd-growth'));
    // From the mega menu, a group title lands on that group on /what-we-do/.
    const mp = await chrome.newPage({ viewport: VIEWPORTS.desktop });
    await mp.goto(BASE + '/');
    await mp.click('[aria-controls="mega-services"]');
    await mp.click('#mega-services a[href="/what-we-do/#wwd-marketing-media"]');
    await mp.waitForURL('**/what-we-do/#wwd-marketing-media');
    await mp.waitForSelector('[data-offer][data-offer-ready]');
    await mp.waitForTimeout(800);
    check('Mega menu group title lands on that group on /what-we-do/', await inView(mp, 'wwd-marketing-media'));
    await mp.close();
  }
`);

// 2. Short screens: the hero check stays; the offer map has no scroll mode any more.
s = s.replace("const hz = await zp.evaluate(() => { const he = document.querySelector('.hero').getBoundingClientRect(); return { bottom: Math.round(he.bottom), vh: innerHeight, mode: document.querySelector('[data-offer]').getAttribute('data-offer-mode') }; });\n    check(`Short screen ${zw}x${zh}: hero fits the first screen and the offer panels still unfold with scroll`, hz.bottom <= hz.vh + 1 && hz.mode === 'scroll', `hero ends ${hz.bottom}/${hz.vh}, mode ${hz.mode}`);",
  "const hz = await zp.evaluate(() => { const he = document.querySelector('.hero').getBoundingClientRect(); return { bottom: Math.round(he.bottom), vh: innerHeight }; });\n    check(`Short screen ${zw}x${zh}: hero fits the first screen`, hz.bottom <= hz.vh + 1, `hero ends ${hz.bottom}/${hz.vh}`);");
if (!s.includes('hero fits the first screen`')) throw new Error('short-screen check not found');

// 3. The scroll-unfold, containment, click-to-scroll, double-click guard and reduced-motion accordion
//    block: removed (that behaviour is gone; offer-scroll-e2e covers the map).
cut('  // ---- Offer panels unfold with scroll on desktop', '    await rm.close();\n  }\n', '', true);
// 4. At 390 px: the "stack" mode is gone; every lane shows its cards and titles stay plain headings.
s = s.replace("  // Below 64em every offer group is open and stacked; titles are headings, not buttons.", '  // At 390 px every offer group shows its cards; titles are headings, not buttons.')
  .replace("      mode: document.querySelector('[data-offer]').getAttribute('data-offer-mode'),\n", '')
  .replace("check('Offer panels at 390: every group open and stacked, titles are plain headings', m.mode === 'stack' && m.open.length", "check('Offer map at 390: every group shown, titles are plain headings', m.open.length");
if (s.includes("m.mode === 'stack'")) throw new Error('390 check not patched');
// 5. Same-page mega menu link: the group "opens" -> the lane is the :target.
s = s.replace("check('Mega menu closes after a same-page link and the group opens', !(await page.isVisible('#mega-services')) && (await page.$eval('#wwd-growth', (e) => e.classList.contains('is-open'))));",
  "check('Mega menu closes after a same-page link and lands on the group', !(await page.isVisible('#mega-services')) && (await page.$eval('#wwd-growth', (e) => e.matches(':target'))));");
if (s.includes("e.classList.contains('is-open')")) throw new Error('an is-open check is left');
// The helper that clicked pills is now unused.
cut('// Click an offer group the way a visitor does', 'const VIEWPORTS', '');

writeFileSync(OUT, s);
console.log(`wrote ${OUT}`);
