import { chromium } from 'playwright-core'; import { readFileSync } from 'node:fs';
const D = 'C:/Users/Piyush.Sharma/Projects/oco-future-site/docs/visual-rollout/shots-css/';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' }); const p = await (await b.newContext()).newPage();
for (const [x, y] of [['before-home-390', 'after-home-390'], ['before-home-390', 'before2-home-390'], ['before-case-390', 'before2-case-390'], ['before2-case-390', 'after-case-390']]) {
  const f = (n) => 'data:image/png;base64,' + readFileSync(D + n + '.png').toString('base64');
  console.log(x, y, await p.evaluate(async ([a, c]) => { const L = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = s; }); const [i1, i2] = await Promise.all([L(a), L(c)]); const g = (i) => { const cv = document.createElement('canvas'); cv.width = i.width; cv.height = i.height; const x = cv.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; }; const d1 = g(i1), d2 = g(i2); let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let k = 0; k < d1.length; k += 4) if (d1[k] !== d2[k] || d1[k + 1] !== d2[k + 1] || d1[k + 2] !== d2[k + 2]) { const px = (k / 4) % i1.width, py = Math.floor(k / 4 / i1.width); x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); } return `bbox x ${x0}-${x1}, y ${y0}-${y1}`; }, [f(x), f(y)]));
}
await b.close();
