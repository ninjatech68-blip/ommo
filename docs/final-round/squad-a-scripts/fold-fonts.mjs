// Squad A: which font families render text in the first screen. node fold-fonts.mjs <base-url>
import { chromium } from 'playwright-core';
const [BASE] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const p of ['/', '/how-we-work/', '/what-we-do/campaign-operations/', '/case-studies/oncology-co-commercialized-launch/', '/contact/', '/what-we-do/']) for (const [w, h] of [[1440, 900], [390, 844]]) {
  const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
  await page.goto(BASE + p, { waitUntil: 'load' });
  const r = await page.evaluate(() => { const fam = {}; for (const el of document.querySelectorAll('body *')) { const t = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); if (!t) continue; const b = el.getBoundingClientRect(); if (b.bottom <= 0 || b.top >= innerHeight || !b.width) continue; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue; const f = cs.fontFamily.split(',')[0].replace(/"/g, ''); (fam[f] = fam[f] || []).length < 3 && fam[f].push(el.tagName + '.' + (el.className || '').toString().split(' ')[0] + '@' + cs.fontWeight); } return fam; });
  console.log(p, w, JSON.stringify(r));
  await page.close();
}
await browser.close();
