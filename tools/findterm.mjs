import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
for (const path of ['/eventops/', '/about/']) {
  await p.goto('http://127.0.0.1:4173' + path);
  console.log(path, await p.evaluate(() => { const t = document.title + ' ' + document.body.innerText; const i = t.search(/\bOCO\b/); const m = [...document.querySelectorAll('[alt],[aria-label],meta[content]')].map((e) => e.getAttribute('alt') || e.getAttribute('aria-label') || e.getAttribute('content')).filter((x) => /\bOCO\b/.test(x)); return [i >= 0 ? t.slice(i - 80, i + 40) : null, m]; }));
}
await b.close();
