// Grading 2026-11: focus-visible re-check with smooth scrolling removed (reducedMotion) and a settle wait,
// so "focus off screen" is not a timing artefact. Records the first 30 tab stops per page. Read-only.
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const BASE = process.argv[2] || 'http://127.0.0.1:4190';
const PAGES = ['/', '/how-we-work/', '/who-we-serve/pharmaceuticals/', '/case-studies/'];
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--disable-gpu'] });
const MOBILE = process.env.VIEW === 'mobile';
const ctx = await browser.newContext({ viewport: MOBILE ? { width: 390, height: 844 } : { width: 1366, height: 900 }, reducedMotion: 'reduce' });
const page = await ctx.newPage();
const out = {};
for (const p of PAGES) {
  await page.goto(BASE + p, { waitUntil: 'load' });
  await page.evaluate(() => { const c = document.querySelector('[data-consent]'); if (c) c.hidden = true; });
  const issues = [];
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab'); await page.waitForTimeout(150);
    const f = await page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const s = getComputedStyle(a); const r = a.getBoundingClientRect();
      const hdr = document.querySelector('header'); const hb = hdr ? hdr.getBoundingClientRect().bottom : 0; const sticky = hdr && getComputedStyle(hdr).position !== 'static';
      const under = sticky && !a.closest('header') && r.top < hb - 2;
      return { tag: a.tagName, txt: (a.textContent || a.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40), outline: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`, shadow: s.boxShadow !== 'none',
        ring: (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none', inView: r.bottom > 0 && r.top < innerHeight && r.width > 0 && r.height > 0, underHeader: under }; });
    if (f && (!f.ring || !f.inView || f.underHeader)) issues.push(f);
  }
  out[p] = issues;
  console.log(p, issues.length, JSON.stringify(issues.slice(0, 4)));
}
await Promise.race([browser.close(), new Promise(r => setTimeout(r, 5000))]);
mkdirSync(join(here, 'out'), { recursive: true });
writeFileSync(join(here, `out/focus-${MOBILE ? 'mobile' : 'desktop'}.json`), JSON.stringify(out, null, 1));
process.exit(0);
