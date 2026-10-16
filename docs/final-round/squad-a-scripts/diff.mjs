// Squad A: pixel diff of before/after PNG pairs in a headless page. node diff.mjs <dir> <tagA> <tagB>
// Prints, per pair, the size of each image and the share of pixels whose RGB differs by more than 24.
import { chromium } from 'playwright-core';
import { readdirSync, readFileSync } from 'node:fs';
const [DIR, A, B] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage();
for (const f of readdirSync(DIR).filter((x) => x.startsWith(A + '-') && x.endsWith('.png'))) {
  const g = B + f.slice(A.length);
  let b; try { b = readFileSync(`${DIR}/${g}`).toString('base64'); } catch { console.log(f, 'no pair'); continue; }
  const a = readFileSync(`${DIR}/${f}`).toString('base64');
  const r = await page.evaluate(async ([a, b]) => {
    const load = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); return i; };
    const [ia, ib] = [await load(a), await load(b)];
    const w = Math.min(ia.width, ib.width), h = Math.min(ia.height, ib.height);
    const px = (im) => { const c = new OffscreenCanvas(w, h); const x = c.getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, w, h).data; };
    const da = px(ia), db = px(ib); let d = 0;
    for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 24) d++;
    return { a: `${ia.width}x${ia.height}`, b: `${ib.width}x${ib.height}`, diffPct: +(100 * d / (w * h)).toFixed(2) };
  }, [a, b]);
  console.log(f.slice(A.length + 1).padEnd(28), r.a.padEnd(11), r.b.padEnd(11), `${r.diffPct}%`);
}
await browser.close();
