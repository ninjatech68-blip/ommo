import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const [w, h] of [[1789, 933], [1440, 900], [1366, 625]]) {
  for (const hash of ['#workflow', '#team', '#stage-05']) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript(() => { try { localStorage.setItem('oco-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: 'x' })); } catch (e) {} });
    const p = await ctx.newPage();
    await p.goto('http://127.0.0.1:4173/how-we-work/' + hash, { waitUntil: 'load' }); await p.waitForTimeout(1500);
    const r = await p.evaluate((hs) => {
      const t = document.getElementById(hs.slice(1)); const tr = t.getBoundingClientRect();
      const pin = document.querySelector('.xp__pin').getBoundingClientRect(); const hd = document.querySelector('.hdr').getBoundingClientRect();
      const overlap = pin.bottom > hd.bottom + 5 && pin.top < innerHeight - 5 && tr.top < pin.bottom && tr.bottom > pin.top;
      return { targetTop: Math.round(tr.top), hdr: Math.round(hd.bottom), pinTop: Math.round(pin.top), pinBottom: Math.round(pin.bottom), overlap };
    }, hash);
    console.log(`${w}x${h} ${hash}`, JSON.stringify(r));
    if (hash === '#workflow' && w === 1440) await p.screenshot({ path: 'docs/zoom-review/hash-before.png' });
    await ctx.close();
  }
}
await b.close();
