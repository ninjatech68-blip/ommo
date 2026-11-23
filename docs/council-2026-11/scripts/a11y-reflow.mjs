// All sitemap pages: reflow at 320x256 (400% of 1280x1024), text-spacing override at 390, heading levels.
import { chromium } from 'playwright-core';
import http from 'node:http';
const BASE = 'http://127.0.0.1:4190';
const sm = await new Promise((res, rej) => http.get(BASE + '/sitemap.xml', (r) => { let d = ''; r.on('data', (c) => d += c); r.on('end', () => res(d)); }).on('error', rej));
const paths = [...sm.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--explicitly-allowed-ports=4190'] });
const ctx = await browser.newContext({ viewport: { width: 320, height: 256 }, bypassCSP: true, reducedMotion: 'reduce' });
const page = await ctx.newPage();
const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, bypassCSP: true, reducedMotion: 'reduce' });
const page2 = await ctx2.newPage();
let bad = 0;
for (const p of paths) {
  await page.goto(BASE + p, { waitUntil: 'load', timeout: 30000 });
  const r = await page.evaluate(() => {
    const sw = document.documentElement.scrollWidth;
    const over = [...document.querySelectorAll('main *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed' && !e.closest('.table-wrap,[data-offer-scroll],.offer__track'); }).slice(0, 3).map((e) => e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className);
    const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter((h) => h.getClientRects().length || h.closest('.bp__text')).map((h) => +h.tagName[1]);
    const skips = []; for (let i = 1; i < hs.length; i++) if (hs[i] > hs[i - 1] + 1) skips.push(`h${hs[i - 1]}>h${hs[i]}`);
    return { sw, over, skips, h1: hs.filter((x) => x === 1).length };
  });
  await page2.goto(BASE + p, { waitUntil: 'load', timeout: 30000 });
  await page2.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }' });
  await page2.waitForTimeout(150);
  const ts = await page2.evaluate(() => ({ sw: document.documentElement.scrollWidth, clip: [...document.querySelectorAll('.proof *, .chart-card *, .bars *, .case-tile *')].filter((e) => e.scrollWidth > e.clientWidth + 2 && ['hidden', 'clip'].includes(getComputedStyle(e).overflowX)).slice(0, 3).map((e) => e.className) }));
  const flag = r.sw > 320 || r.skips.length || r.h1 !== 1 || ts.sw > 390 || ts.clip.length;
  if (flag) bad++;
  console.log(flag ? 'FLAG' : 'ok  ', p, 'sw320', r.sw, r.over.join(','), 'h1', r.h1, 'skips', r.skips.join(' '), '| spacing390 sw', ts.sw, ts.clip.join(','));
}
console.log('pages', paths.length, 'flagged', bad);
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
