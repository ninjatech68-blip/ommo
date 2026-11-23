import { chromium } from 'playwright-core';
const base = process.argv[2] || 'http://127.0.0.1:4190';
const tag = process.argv[3] || 'new';
const widths = (process.argv[4] || '1440,390').split(',').map(Number);
const pages = (process.argv[5] || '/').split(',');
const out = 'docs/council-2026-11/shots-ux/';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const w of widths) {
  const ctx = await b.newContext({ viewport: { width: w, height: w > 800 ? 900 : 844 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('ommo-consent', 'denied'); } catch {} });
  const p = await ctx.newPage();
  for (const path of pages) {
    await p.goto(base + path, { waitUntil: 'load', timeout: 30000 });
    // dismiss consent if shown
    const c = p.locator('[data-consent-choice="denied"]').first();
    if (await c.isVisible().catch(() => false)) await c.click();
    // scroll through to trigger reveals
    const h = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 600) { await p.evaluate(y => window.scrollTo(0, y), y); await p.waitForTimeout(60); }
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(400);
    const ox = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const name = (path === '/' ? 'home' : path.replace(/^\/|\/$/g, '').replace(/\//g, '_'));
    const seg = w > 800 ? 1500 : 1700; const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let i = 0, y = 0; y < H; i++, y += seg) await p.screenshot({ path: `${out}${tag}-${name}-${w}-${i}.png`, fullPage: true, clip: { x: 0, y, width: w, height: Math.min(seg, H - y) } });
    console.log(w, path, 'h=', h, 'overflowX=', ox);
  }
  await ctx.close();
}
await b.close();
