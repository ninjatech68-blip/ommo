// Pixel diff of two screenshot folders (same file names), decoded in Chrome's canvas.
// Usage: node pixel-diff.mjs <dirA> <dirB>  -> per file: size match, differing pixels, max channel delta.
import { chromium } from 'playwright-core';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const [A, B] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const p = await b.newPage();
for (const f of readdirSync(B).filter((x) => x.endsWith('.png'))) {
  const r = await p.evaluate(async ([a, c]) => {
    const load = async (d) => { const im = new Image(); im.src = 'data:image/png;base64,' + d; await im.decode(); const cv = new OffscreenCanvas(im.width, im.height); const x = cv.getContext('2d'); x.drawImage(im, 0, 0); return { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data }; };
    const i = await load(a), j = await load(c);
    if (i.w !== j.w || i.h !== j.h) return { size: `${i.w}x${i.h} vs ${j.w}x${j.h}` };
    let n = 0, max = 0; for (let k = 0; k < i.d.length; k += 4) { const m = Math.max(Math.abs(i.d[k] - j.d[k]), Math.abs(i.d[k + 1] - j.d[k + 1]), Math.abs(i.d[k + 2] - j.d[k + 2])); if (m) { n++; if (m > max) max = m; } }
    return { size: `${i.w}x${i.h}`, diffPx: n, pct: +(100 * n / (i.w * i.h)).toFixed(3), max };
  }, [readFileSync(join(A, f)).toString('base64'), readFileSync(join(B, f)).toString('base64')]);
  console.log(f.padEnd(22), JSON.stringify(r));
}
await b.close(); process.exit(0);
