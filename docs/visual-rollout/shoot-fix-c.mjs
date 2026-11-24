// Fix squad C: screenshots of the What we do operations map on home and /what-we-do/.
// Usage: node docs/visual-rollout/shoot-fix-c.mjs [siteDir=.out-fixc] [tag=after]
// 1440 and 390 px, normal and reduced motion, plus a keyboard-focus shot. Serves the build with a
// throwaway DATA_DIR (nothing in local-data/ is touched).
import { chromium } from 'playwright-core';
import path from 'node:path';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { startServer } from '../../tests/helpers/serve.mjs';

const SITE = (process.argv[2] || '.out-fixc').replace(/[^a-z0-9._-]/gi, '');
const TAG = process.argv[3] || 'after';
const OUT = path.resolve(import.meta.dirname, 'shots-fix-c');
mkdirSync(OUT, { recursive: true });
const DATA = mkdtempSync(path.join(tmpdir(), 'ommo-fixc-shot-'));
const server = await startServer({ env: { SITE_DIR: SITE, DATA_DIR: DATA } });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const errors = [];
const PAGES = [['home', '/', 'section:has(#do-h)'], ['wwd', '/what-we-do/', 'section#offer']];
const MODES = TAG === 'before' ? [['1440', 1440, 900, false], ['390', 390, 844, false]] : [['1440', 1440, 900, false], ['390', 390, 844, false], ['1440-reduced', 1440, 900, true], ['390-reduced', 390, 844, true]];
try {
  for (const [mode, w, h, rm] of MODES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: rm ? 'reduce' : 'no-preference', deviceScaleFactor: 1, bypassCSP: true });
    await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: 99, at: 'shot' })); } catch (e) { /* */ } });
    for (const [name, url, sel] of PAGES) {
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(`${mode} ${name}: ${e.message}`));
      await page.goto(server.base + url, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.addStyleTag({ content: '.hdr, .consent, .sticky-cta { visibility: hidden !important; }' });
      const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      if (sw[0] > sw[1]) errors.push(`${mode} ${name}: horizontal scroll ${sw[0]} > ${sw[1]}`);
      const sec = await page.$(sel);
      await sec.screenshot({ path: path.join(OUT, `${TAG}-${name}-${mode}.png`) });
      if (TAG !== 'before' && mode.endsWith('reduced')) {
        // Keyboard focus: tab to the second card of the second lane.
        const id = await page.evaluate(() => document.querySelectorAll('[data-offer] .omap__lane')[1].querySelectorAll('.offer-card')[1].getAttribute('href'));
        await page.focus(`[data-offer] .omap__lane:nth-child(2) li:nth-child(1) a`);
        await page.keyboard.press('Tab');
        const lane = await page.$('[data-offer] .omap__lane:nth-child(2)');
        await lane.scrollIntoViewIfNeeded();
        await lane.screenshot({ path: path.join(OUT, `${TAG}-${name}-${mode}-focus.png`) });
        const f = await page.evaluate(() => document.activeElement.getAttribute('href'));
        if (f !== id) errors.push(`${mode} ${name}: focus on ${f}, expected ${id}`);
      }
      await page.close();
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  await server.stop();
  try { rmSync(DATA, { recursive: true, force: true }); } catch { /* */ }
}
console.log(errors.length ? errors.join('\n') : 'no errors');
