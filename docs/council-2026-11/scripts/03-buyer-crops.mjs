import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })).newPage();
const shots = [['/what-we-do/omnichannel-strategy-orchestration/', 'figure:has-text("Illustrative shape")', 'zoom-strategy-illustrative'],
 ['/case-studies/', '.proof-outcomes figure, .proof-outcomes [role=img]', 'zoom-hub-chart'],
 ['/case-studies/integrated-hcp-event-framework/', '.case-proof', 'zoom-case-event-proof-chart']];
for (const [path, sel, name] of shots) {
  await p.goto('http://127.0.0.1:4190' + path, { waitUntil: 'load', timeout: 30000 });
  const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
  await l.screenshot({ path: `docs/council-2026-11/shots-buyer/${name}.png` });
}
await b.close(); console.log('ok');
