// Type audit: computed font sizes/weights/line-heights for key roles across pages and viewports.
//   node tools/type-audit.mjs [base]
import { chromium } from 'playwright-core';
const BASE = process.argv[2] || 'http://127.0.0.1:4173';
const ROLES = [
  ['hero h1', '.hero h1, .phero h1'], ['lead', '.hero .lead, .phero .lead, .lead'], ['kicker', '.kicker'],
  ['h2 (section)', 'main h2:not(.visually-hidden)'], ['h3 (card)', 'main h3'], ['body p', 'main p'],
  ['nav link', '.nav__link, .nav__btn'], ['button', '.btn'], ['card text', '.card p, .offer-card__title'], ['small/meta', '.small, .muted, figcaption'],
];
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const [w, h] of [[1366, 625], [1536, 730], [1920, 950], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const agg = {};
  for (const path of ['/', '/what-we-do/campaign-operations/', '/how-we-work/', '/case-studies/mid-year-vendor-transition/']) {
    await p.goto(BASE + path, { waitUntil: 'networkidle' });
    const r = await p.evaluate((roles) => Object.fromEntries(roles.map(([n, s]) => { const el = [...document.querySelectorAll(s)].find((e) => e.offsetParent && e.textContent.trim()); if (!el) return [n, null]; const cs = getComputedStyle(el); return [n, `${parseFloat(cs.fontSize).toFixed(1)}/${(parseFloat(cs.lineHeight) / parseFloat(cs.fontSize) || 0).toFixed(2)} w${cs.fontWeight}`]; })), ROLES);
    for (const [k, v] of Object.entries(r)) { if (v) (agg[k] ||= new Set()).add(v); }
  }
  console.log(`\n${w}x${h}`); for (const [k, v] of Object.entries(agg)) console.log(`  ${k.padEnd(14)} ${[...v].join(' | ')}`);
  await p.close();
}
await b.close();
