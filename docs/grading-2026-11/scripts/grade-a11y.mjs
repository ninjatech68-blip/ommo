// Grading 2026-11: axe-core + quick structural checks on 8 key pages of the preview (:4190).
// Read-only. Usage: node docs/grading-2026-11/scripts/grade-a11y.mjs [base]
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const BASE = process.argv[2] || 'http://127.0.0.1:4190';
const axeSrc = readFileSync(join(here, '../../../node_modules/axe-core/axe.min.js'), 'utf8');
const PAGES = ['/', '/what-we-do/', '/what-we-do/campaign-operations/', '/how-we-work/',
  '/who-we-serve/pharmaceuticals/', '/case-studies/', '/case-studies/oncology-co-commercialized-launch/', '/contact/'];
const EXTRA = ['/rfp/', '/trust/', '/ai/', '/eventops/', '/about/', '/cookies/', '/nope-404/'];
// SET=core-desktop | extra-desktop | core-mobile (each run is short, to keep machine load light)
const SET = process.env.SET || 'core-desktop';
const VIEWS = SET.endsWith('mobile') ? [{ name: 'mobile', width: 390, height: 844 }] : [{ name: 'desktop', width: 1366, height: 900 }];

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--disable-gpu'] });
const out = [];
mkdirSync(join(here, 'out'), { recursive: true });
for (const v of VIEWS) {
  const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, bypassCSP: true });
  const page = await ctx.newPage();
  const list = SET.startsWith('extra') ? EXTRA : PAGES;
  for (const p of list) {
    const resp = await page.goto(BASE + p, { waitUntil: 'load' });
    await page.waitForTimeout(400);
    // scroll through so lazy/reveal content is present
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } window.scrollTo(0, 0); });
    await page.addScriptTag({ content: axeSrc });
    const axe = await page.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
      return { violations: r.violations.map(x => ({ id: x.id, impact: x.impact, n: x.nodes.length, sample: x.nodes.slice(0, 3).map(n => n.target.join(' ')) })),
        incomplete: r.incomplete.map(x => ({ id: x.id, n: x.nodes.length })) };
    });
    const info = await page.evaluate(() => {
      const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(h => h.offsetParent !== null || getComputedStyle(h).position === 'fixed');
      let skips = []; let prev = 0;
      for (const h of hs) { const l = +h.tagName[1]; if (prev && l > prev + 1) skips.push(`${h.tagName}:${h.textContent.trim().slice(0, 40)}`); prev = l; }
      const svgText = [...document.querySelectorAll('main svg text')].filter(t => t.getBoundingClientRect().width > 0);
      const small = svgText.map(t => { const r = t.getBoundingClientRect(); const fs = parseFloat(getComputedStyle(t).fontSize); const svg = t.ownerSVGElement; const sc = svg && svg.viewBox.baseVal && svg.viewBox.baseVal.width ? svg.getBoundingClientRect().width / svg.viewBox.baseVal.width : 1; return fs * sc; }).filter(px => px < 11.5);
      const diagrams = [...document.querySelectorAll('main svg')].filter(s => s.getBoundingClientRect().width > 200);
      const diagA11y = diagrams.map(s => ({ role: s.getAttribute('role'), label: !!(s.getAttribute('aria-label') || s.getAttribute('aria-labelledby') || s.querySelector('title')), hidden: s.getAttribute('aria-hidden') }));
      const ff = el => el ? getComputedStyle(el).fontFamily.split(',')[0].replace(/"/g, '') : null;
      return {
        title: document.title, lang: document.documentElement.lang,
        h1: [...document.querySelectorAll('h1')].map(h => h.textContent.trim().replace(/\s+/g, ' ')),
        headingSkips: skips,
        hOverflow: document.documentElement.scrollWidth - window.innerWidth,
        imgsNoAlt: [...document.images].filter(i => !i.hasAttribute('alt')).length,
        skipLink: !!document.querySelector('a[href="#main"],a.skip,a[class*=skip]'),
        svgTextUnder11_5px: small.length, svgTextTotal: svgText.length,
        diagrams: diagA11y, showAsList: !!document.querySelector('[data-kit-list], .kit-list, button[aria-controls*=list], details.kit__list') || /Show as list/i.test(document.body.innerText),
        fonts: { h1: ff(document.querySelector('h1')), h2: ff(document.querySelector('main h2')), body: ff(document.querySelector('main p')) },
        canvasCharts: document.querySelectorAll('main canvas, [class*=chart]').length,
        bannedOMMOAlone: (document.body.innerText.match(/\bOMMO\b/g) || []).length,
        oldNames: /\bOCO\b|Omnichannel Campaign Operations/.test(document.body.innerText),
      };
    });
    // keyboard: first 20 tab stops must show a visible focus indicator
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.click(5, 5).catch(() => {});
    let noRing = [];
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab');
      const f = await page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const s = getComputedStyle(a); const r = a.getBoundingClientRect();
        return { tag: a.tagName, txt: (a.textContent || a.getAttribute('aria-label') || '').trim().slice(0, 30), ring: (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none', inView: r.bottom > 0 && r.top < innerHeight && r.width > 0 }; });
      if (f && (!f.ring || !f.inView)) noRing.push(f);
    }
    out.push({ view: v.name, path: p, status: resp.status(), ...info, axeViolations: axe.violations, axeIncomplete: axe.incomplete, focusIssues: noRing });
    console.log(v.name, p, resp.status(), 'axe:', axe.violations.map(x => `${x.id}(${x.n})`).join(',') || '0', 'overflow:', info.hOverflow, 'smallSvgText:', info.svgTextUnder11_5px, 'focusIssues:', noRing.length);
    writeFileSync(join(here, `out/a11y-${SET}.json`), JSON.stringify(out, null, 1)); // incremental
  }
  await Promise.race([ctx.close(), new Promise(r => setTimeout(r, 5000))]);
}
await Promise.race([browser.close(), new Promise(r => setTimeout(r, 5000))]);
writeFileSync(join(here, `out/a11y-${SET}.json`), JSON.stringify(out, null, 1));
process.exit(0);
