// Count computed font families of visible text elements, and visible "Indegene" mentions. Read-only.
import { chromium } from 'playwright-core';
const BASE = process.argv[2] || 'http://127.0.0.1:4391';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
for (const path of ['/', '/what-we-do/campaign-operations/', '/case-studies/cardiovascular-digital-first-transition/']) {
  await p.goto(BASE + path, { waitUntil: 'load' });
  const r = await p.evaluate(() => {
    const c = {}; const sizes = {};
    for (const e of document.querySelectorAll('body *')) {
      if (!e.offsetParent || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const s = getComputedStyle(e); const f = s.fontFamily.split(',')[0].replace(/"/g, '') + ' ' + e.tagName.replace(/^H\d$/, 'H').replace(/^(P|LI|SPAN|A|DD|DT|STRONG|EM|SMALL|LABEL|BUTTON|DIV|FIGCAPTION|TD|TH)$/, 'text');
      c[f] = (c[f] || 0) + 1; sizes[s.fontSize] = (sizes[s.fontSize] || 0) + 1;
    }
    const header = document.querySelector('header').innerText; const footer = document.querySelector('footer').innerText;
    const ind = (document.querySelector('main').innerText.match(/Indegene/g) || []).length;
    return { fonts: c, distinctSizes: Object.keys(sizes).length, sizes, indegeneInHeader: /Indegene/.test(header), indegeneInMain: ind, footerIndegene: (footer.match(/Indegene/g) || []).length };
  });
  console.log(path, JSON.stringify(r));
}
await b.close();
