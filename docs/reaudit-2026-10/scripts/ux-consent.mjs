// Consent bar footprint per viewport (fixed element, so measured by rect, not offsetParent). Private server only.
import { chromium } from 'playwright-core';
const BASE = process.argv[2]; if (BASE.includes(':4173')) throw new Error('private only');
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const [k, vp] of Object.entries({ d1440: [1440, 900], l1366: [1366, 625], m390: [390, 844] })) {
  const c = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, isMobile: k === 'm390', deviceScaleFactor: k === 'm390' ? 2 : 1 });
  const p = await c.newPage();
  for (const path of ['/', '/contact/', '/case-studies/']) {
    await p.goto(BASE + path, { waitUntil: 'load' }); await p.waitForTimeout(600);
    const r = await p.evaluate(() => { const e = document.querySelector('[data-consent]'); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return { h: Math.round(r.height), pct: Math.round(100 * r.height / innerHeight), pos: getComputedStyle(e).position }; });
    const ind = await p.evaluate(() => { const t = document.body.innerText.slice(0, 4000); const fold = [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().top < innerHeight && /Indegene/.test(e.textContent) && !e.children.length).length; return fold; });
    console.log(k, path, JSON.stringify(r), 'Indegene text nodes in first viewport:', ind);
  }
  await c.close();
}
await b.close();
