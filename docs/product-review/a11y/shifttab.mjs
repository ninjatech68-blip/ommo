import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
const ctx = await b.newContext({ viewport: vp, reducedMotion: 'reduce' });
await ctx.addInitScript(() => localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: 't' })));
const page = await ctx.newPage();
for (const u of ['/trust/', '/rfp/', '/what-we-do/campaign-operations/']) {
  await page.goto('http://127.0.0.1:4173' + u);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await page.focus('footer a');
  const cov = [];
  for (let i = 0; i < 80; i++) { await page.keyboard.press('Shift+Tab');
    const c = await page.evaluate(() => { const el = document.activeElement; const r = el.getBoundingClientRect(); if (!r.width || el.closest('.hdr,.jump')) return null; const pts = [[r.left + 3, r.top + 3], [r.right - 3, r.top + 3], [r.left + r.width / 2, r.top + r.height / 2], [r.left + 3, r.bottom - 3], [r.right - 3, r.bottom - 3]]; let n = 0, by = ''; for (const [x, y] of pts) { if (y < 0 || y >= innerHeight) { n++; continue; } const t = document.elementFromPoint(Math.min(Math.max(x,0),innerWidth-1), y); const k = t && !el.contains(t) && t.closest('.hdr,.jump,.sticky-cta,.review-bar'); if (k) { n++; by = String(k.className).split(' ')[0]; } } return n >= 5 && by ? { el: el.textContent.trim().slice(0, 30), by } : null; });
    if (c) cov.push(c); }
  console.log(vp.width, u, 'shift-tab fully obscured:', JSON.stringify(cov.slice(0, 5)), cov.length);
}
await ctx.close(); }
await b.close();
