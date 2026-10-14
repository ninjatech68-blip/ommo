import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
await p.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
console.log(await p.evaluate(() => {
  const res = [];
  const kids = [...document.querySelectorAll('.case-rows *, .case-rows')];
  for (const k of kids) { const d = k.style.display; k.style.display = 'none'; res.push(`${k.tagName}.${k.className} -> ${document.documentElement.scrollWidth}`); k.style.display = d; }
  return res.join('\n');
}));
await b.close();
