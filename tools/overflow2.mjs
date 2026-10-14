import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
await p.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
console.log('sw', await p.evaluate(() => document.documentElement.scrollWidth));
await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } });
console.log('sw after', await p.evaluate(() => document.documentElement.scrollWidth));
console.log(await p.evaluate(() => { const W = 390; const out = []; document.querySelectorAll('*').forEach((e) => { const x = e.getBoundingClientRect(); if (x.right > W + 1) out.push(`${e.tagName.toLowerCase()}.${[...e.classList].join('.')} r=${Math.round(x.right)} w=${Math.round(x.width)}`); }); return out.slice(0, 15).join('\n'); }));
await b.close();
