import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
let bad = 0;
for (const [w, h] of [[1789, 933], [1440, 900], [1366, 625]]) {
  for (const hash of ['#workflow', '#stage-05', '#team', '#models', '#governance']) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript(() => { try { localStorage.setItem('oco-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: 'x' })); } catch (e) {} });
    // Slow fonts: the condition that left the pin measured against the wrong page height.
    await ctx.route('**/*.woff2', async (r) => { await new Promise((ok) => setTimeout(ok, 2500)); await r.continue(); });
    const p = await ctx.newPage();
    await p.goto('http://127.0.0.1:4173/how-we-work/' + hash, { waitUntil: 'load' }); await p.waitForTimeout(1200);
    const r = await p.evaluate((hs) => {
      const t = document.getElementById(hs.slice(1)); if (!t) return { missing: true };
      const tr = t.getBoundingClientRect(); const hd = document.querySelector('.hdr').getBoundingClientRect();
      const head = document.querySelector('#workflow h2').getBoundingClientRect(); const pin = document.querySelector('.xp__pin').getBoundingClientRect();
      const pinOverHeading = head.bottom > hd.bottom && head.top < innerHeight && pin.top < head.bottom - 2 && pin.bottom > head.top;
      return { targetTop: Math.round(tr.top), hdr: Math.round(hd.bottom), pinOverHeading };
    }, hash);
    const ok = !r.missing && !r.pinOverHeading && r.targetTop >= r.hdr - 2 && r.targetTop <= r.hdr + 140;
    if (!ok) bad++;
    console.log(ok ? 'ok  ' : 'FAIL', `${w}x${h} ${hash}`, JSON.stringify(r));
    await ctx.close();
  }
}
console.log('failures', bad);
await b.close();
