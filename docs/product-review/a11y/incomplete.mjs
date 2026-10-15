import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const AXE = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
await ctx.addInitScript(() => localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: 't' })));
const page = await ctx.newPage();
const agg = {};
for (const u of ['/', '/what-we-do/', '/what-we-do/measurement-analytics/', '/eventops/', '/ai/', '/how-we-work/', '/about/', '/rfp/', '/trust/', '/case-studies/ophthalmology-co-promotion/', '/who-we-serve/pharmaceuticals/']) {
  await page.goto('http://127.0.0.1:4173' + u); await page.evaluate(AXE);
  const r = await page.evaluate(async () => (await axe.run(document, { runOnly: ['color-contrast'] })).incomplete.flatMap((v) => v.nodes.map((n) => { const d = (n.any[0] || {}).data || {}; return { t: n.target.join(' ').slice(-60), msg: (n.any[0] || {}).message?.slice(0, 90), fg: d.fgColor, bg: d.bgColor, cr: d.contrastRatio, fs: d.fontSize }; })));
  for (const x of r) { const k = x.msg?.replace(/[\d.]+/g, '#'); (agg[k] = agg[k] || []).push(u + ' ' + x.t + ' ' + (x.fg || '') + '/' + (x.bg || '') + ' ' + (x.cr || '')); }
}
for (const [k, v] of Object.entries(agg)) { console.log('\n##', k, v.length); v.slice(0, 6).forEach((s) => console.log('  ', s)); }
await b.close();
