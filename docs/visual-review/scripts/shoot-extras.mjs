// Review-only: viewport frames of scroll-driven visuals, consent banner hidden, plus an icon contact sheet.
import { chromium } from 'playwright-core';
import path from 'node:path';
import { icon } from '../../../src/templates/components.mjs';
import fs from 'node:fs';
const BASE = 'http://127.0.0.1:4173';
const OUT = path.resolve(import.meta.dirname, '../ours');
const HIDE = '.consent{display:none!important}';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });

async function frames(name, url, sel, n, vp) {
  const [w, h] = vp === 'd' ? [1440, 900] : [390, 844];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, bypassCSP: true });
  const page = await ctx.newPage();
  await page.goto(BASE + url, { waitUntil: 'load' });
  await page.addStyleTag({ content: HIDE });
  await page.waitForTimeout(800);
  const r = await page.evaluate((s) => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); return { top: b.top + scrollY, height: b.height }; }, sel);
  if (!r) { console.log('missing', name, sel); await ctx.close(); return; }
  for (let i = 0; i < n; i++) {
    const y = r.top - 40 + (Math.max(r.height - h, 0) * i) / Math.max(n - 1, 1);
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/${name}--${vp}--frame${i + 1}.png` });
  }
  await ctx.close();
}
// Above-the-fold heroes for every page, consent hidden
const HEROES = [['home', '/'], ['wwd', '/what-we-do/'], ['svc-campaign-operations', '/what-we-do/campaign-operations/'], ['how-we-work', '/how-we-work/'], ['eventops', '/eventops/'], ['ai', '/ai/'], ['who-we-serve', '/who-we-serve/'], ['industry-pharma', '/who-we-serve/pharmaceuticals/'], ['case-studies', '/case-studies/'], ['case-cardio', '/case-studies/cardiovascular-digital-first-transition/'], ['about', '/about/'], ['trust', '/trust/']];
for (const vp of ['d', 'm']) {
  const [w, h] = vp === 'd' ? [1440, 900] : [390, 844];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, bypassCSP: true });
  for (const [name, url] of HEROES) {
    const page = await ctx.newPage();
    await page.goto(BASE + url, { waitUntil: 'load' });
    await page.addStyleTag({ content: HIDE });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/${name}--${vp}--fold.png` });
    await page.close();
  }
  await ctx.close();
}
await frames('how-we-work-assembly', '/how-we-work/', '[data-xp], .xp, #workflow', 6, 'd');
await frames('how-we-work-assembly', '/how-we-work/', '[data-xp], .xp, #workflow', 3, 'm');
await frames('home-offer', '/', '[data-offer-track]', 4, 'd');
await frames('wwd-offer', '/what-we-do/', '[data-offer-track]', 4, 'd');
await frames('svc-campaign-operations-how', '/what-we-do/campaign-operations/', 'figure.bp', 1, 'm');

// Icon contact sheet
const src = fs.readFileSync(path.resolve(import.meta.dirname, '../../../src/templates/components.mjs'), 'utf8');
const names = [...src.slice(src.indexOf('const ICONS'), src.indexOf('};', src.indexOf('const ICONS'))).matchAll(/^\s+([a-z0-9]+):/gm)].map((m) => m[1]);
const cells = names.map((n) => `<div class="c">${icon(n)}<span>${n}</span></div>`).join('');
const ctx = await browser.newContext({ viewport: { width: 1200, height: 600 } });
const page = await ctx.newPage();
await page.setContent(`<style>body{font:13px system-ui;margin:24px;color:#0B1630}.g{display:grid;grid-template-columns:repeat(10,1fr);gap:16px}.c{display:grid;justify-items:center;gap:8px;padding:12px;border:1px solid #e3e8f0}.icon{width:32px;height:32px;color:#004E9D}</style><div class="g">${cells}</div>`);
await page.screenshot({ path: `${OUT}/icon-set--sheet.png`, fullPage: true });
console.log('icons', names.length);
await browser.close();
