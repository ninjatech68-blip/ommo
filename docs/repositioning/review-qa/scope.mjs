// QA scratch: RFP scope checkbox clicking in Chrome/Edge.
import { chromium } from 'playwright-core';
const exe = process.env.BROWSER === 'msedge' ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const b = await chromium.launch({ executablePath: exe });
const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
await c.addInitScript(() => localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })));
const p = await c.newPage();
await p.goto('http://127.0.0.1:4191/rfp/');
const info = await p.$$eval('input[name="scope"]', (xs) => xs.map((x) => { const r = x.getBoundingClientRect(); const lab = x.closest('label') || document.querySelector(`label[for="${x.id}"]`); const lr = lab?.getBoundingClientRect(); return { v: x.value, r: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], lab: lr ? [Math.round(lr.x), Math.round(lr.y), Math.round(lr.width), Math.round(lr.height)] : null, op: getComputedStyle(x).opacity, pos: getComputedStyle(x).position, app: getComputedStyle(x).appearance }; }));
console.log(JSON.stringify(info.slice(0, 3)));
for (const mode of ['check', 'labelclick', 'force']) {
  await p.goto('http://127.0.0.1:4191/rfp/');
  try {
    if (mode === 'check') await p.check('#rfp-scope-0', { timeout: 3000 });
    if (mode === 'labelclick') await p.click('label[for="rfp-scope-0"], #rfp-scope-0 >> xpath=ancestor::label', { timeout: 3000 });
    if (mode === 'force') { const bx = await p.locator('#rfp-scope-0').boundingBox(); await p.mouse.click(bx.x + bx.width / 2, bx.y + bx.height / 2); }
  } catch (e) { console.log(mode, 'ERR', e.message.split('\n').slice(0, 6).join(' / ')); }
  const st = await p.$eval('#rfp-scope-0', (x) => x.checked);
  const bx = await p.locator('#rfp-scope-0').boundingBox();
  const top = await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? e.tagName + '.' + e.className + '#' + e.id : null; }, [bx.x + bx.width / 2, bx.y + bx.height / 2]);
  console.log(process.env.BROWSER || 'chrome', mode, 'checked=', st, 'element at point:', top, 'box', JSON.stringify(bx));
}
await b.close();
