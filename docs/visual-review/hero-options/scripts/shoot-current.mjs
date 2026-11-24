// Review-only: first-viewport captures of every inner page type on the read-only preview (:4190), 1440 and 390.
// Also records hero box metrics (height, columns, right-column content) to current/metrics.json.
import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
const BASE = process.env.PREVIEW || 'http://127.0.0.1:4190';
const OUT = path.resolve(import.meta.dirname, '../current');
const PAGES = [
  ['what-we-do', '/what-we-do/'],
  ['service', '/what-we-do/campaign-operations/'],
  ['eventops', '/eventops/'],
  ['ai', '/ai/'],
  ['who-we-serve', '/who-we-serve/'],
  ['industry', '/who-we-serve/pharmaceuticals/'],
  ['how-we-work', '/how-we-work/'],
  ['case-studies', '/case-studies/'],
  ['case', '/case-studies/oncology-co-commercialized-launch/'],
  ['about', '/about/'],
  ['trust', '/trust/'],
  ['rfp', '/rfp/'],
  ['contact', '/contact/'],
];
const VIEWS = [['d', 1440, 900], ['m', 390, 844]];
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const metrics = {};
for (const [vk, w, h] of VIEWS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, bypassCSP: true });
  // keep the consent bar out of the captures
  await ctx.addInitScript(() => { try { localStorage.setItem('consent', JSON.stringify({ analytics: false, ts: Date.now() })); } catch {} });
  for (const [name, url] of PAGES) {
    const page = await ctx.newPage();
    await page.goto(BASE + url, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: 'section.consent,[data-consent]{display:none!important}' });
    await page.waitForTimeout(700);
    const m = await page.evaluate(() => {
      const hero = document.querySelector('main section, .phero');
      const ph = document.querySelector('.phero') || hero;
      if (!ph) return null;
      const r = ph.getBoundingClientRect();
      const kids = [...(ph.querySelector('.phero__inner') || ph).children].map((k) => ({ cls: k.className, w: Math.round(k.getBoundingClientRect().width), h: Math.round(k.getBoundingClientRect().height), text: k.innerText.replace(/\s+/g, ' ').slice(0, 220) }));
      const h1 = ph.querySelector('h1');
      const cs = h1 ? getComputedStyle(h1) : null;
      const next = ph.nextElementSibling;
      return { top: Math.round(r.top + scrollY), height: Math.round(r.height), cls: ph.className, bg: getComputedStyle(ph).backgroundImage.slice(0, 80) || getComputedStyle(ph).backgroundColor,
        h1: h1 && { text: h1.innerText, size: cs.fontSize, weight: cs.fontWeight, family: cs.fontFamily.split(',')[0] }, cols: kids,
        next: next && { cls: next.className, bg: getComputedStyle(next).backgroundColor } };
    });
    metrics[`${name}-${vk}`] = m;
    await page.screenshot({ path: `${OUT}/${name}-${vk}.png` });
    await page.close();
  }
  await ctx.close();
}
fs.writeFileSync(`${OUT}/metrics.json`, JSON.stringify(metrics, null, 1));
await browser.close();
console.log('done');
