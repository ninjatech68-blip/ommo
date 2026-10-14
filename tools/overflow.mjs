import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const path of ['/', '/contact/', '/how-we-work/', '/what-we-do/campaign-operations/']) {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.goto('http://127.0.0.1:4173' + path, { waitUntil: 'networkidle' });
  const r = await p.evaluate(() => { const W = document.documentElement.clientWidth; const out = []; document.querySelectorAll('body *').forEach((e) => { const x = e.getBoundingClientRect(); if (x.right > W + 1 && x.width > 0) out.push(`${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${Math.round(x.right)}`); }); return [document.documentElement.scrollWidth, out.slice(0, 8)]; });
  console.log(path, JSON.stringify(r));
}
await b.close();
