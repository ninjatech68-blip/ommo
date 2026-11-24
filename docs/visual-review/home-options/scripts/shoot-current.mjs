// Review-only: captures the live preview (:4190, read only) home and a few inner pages at 1440 and 390.
import { chromium } from 'playwright-core';
import path from 'node:path';
const OUT = path.resolve(import.meta.dirname, '../current');
const PAGES = [['home', '/'], ['what-we-do', '/what-we-do/'], ['how-we-work', '/how-we-work/'], ['service', '/what-we-do/campaign-operations/'], ['case-studies', '/case-studies/']];
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const metrics = {};
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  for (const [k, u] of PAGES) {
    await page.goto('http://127.0.0.1:4190' + u, { waitUntil: 'networkidle' });
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); await document.fonts.ready; });
    await page.waitForTimeout(400);
    if (k === 'home') metrics[w] = await page.evaluate(() => [...document.querySelectorAll('main > section, main > * > section, section')].filter((s) => !s.parentElement.closest('section')).map((s) => { const r = s.getBoundingClientRect(); const h2 = s.querySelector('h1,h2'); const cs = h2 ? getComputedStyle(h2) : null; return { cls: s.className, h: Math.round(r.height), head: h2?.textContent.trim().slice(0, 60), font: cs ? `${cs.fontFamily.split(',')[0]} ${cs.fontWeight} ${cs.fontSize}` : '' }; }));
    await page.screenshot({ path: `${OUT}/${k}-${w === 1440 ? 'd' : 'm'}.png`, fullPage: true });
    await page.screenshot({ path: `${OUT}/${k}-${w === 1440 ? 'd' : 'm'}-top.png` });
  }
  await ctx.close();
}
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]);
console.log(JSON.stringify(metrics, null, 1));
process.exit(0);
