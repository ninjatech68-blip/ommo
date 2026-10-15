// QA scratch: what does a double-click on a closed offer header do?
import { chromium } from 'playwright-core';
const exe = process.env.BROWSER === 'msedge' ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const b = await chromium.launch({ executablePath: exe });
for (const w of (process.env.W || '1440,1280,1024,390').split(',').map(Number)) {
  for (const path of (process.env.P || '/what-we-do/,/').split(',')) {
    for (let from = 0; from < 4; from++) for (let to = 0; to < 4; to++) {
      if (from === to) continue;
      const c = await b.newContext({ viewport: { width: w, height: 900 } });
      await c.addInitScript(() => localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })));
      const p = await c.newPage();
      const t0 = Date.now(); await p.goto('http://127.0.0.1:4173' + path, { waitUntil: 'domcontentloaded' }); await p.waitForLoadState('load', { timeout: 8000 }).catch(() => console.log('LOAD SLOW', w, path, Date.now() - t0));
      const btns = await p.$$('[data-offer] .offer__trigger');
      if (from !== 0) { await btns[from].click(); await p.waitForTimeout(600); }
      await btns[to].scrollIntoViewIfNeeded();
      const box = await btns[to].boundingBox();
      await p.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
      await p.waitForTimeout(900);
      const url = p.url();
      if (!url.endsWith(path) && !url.includes(path + '#')) console.log(`${w} ${path} open=${from} dblclick header ${to} -> NAVIGATED to ${url}`);
      await c.close();
    }
  }
}
await b.close();
