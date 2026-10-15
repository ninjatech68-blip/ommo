// Infinite / long CSS animations still running with motion allowed (2.2.2), per page.
import { chromium } from 'playwright-core';
setTimeout(() => process.exit(2), 150000);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
for (const u of ['/', '/what-we-do/', '/ai/', '/how-we-work/', '/eventops/', '/about/', '/rfp/']) {
  await p.goto('http://127.0.0.1:4247' + u); await p.waitForTimeout(1500);
  console.log(u, await p.evaluate(() => JSON.stringify(document.getAnimations().filter((a) => { const t = a.effect && a.effect.getComputedTiming(); return t && (t.iterations === Infinity || t.endTime > 5000); }).map((a) => (a.animationName || a.constructor.name) + ':' + (a.effect.target && a.effect.target.className.toString().split(' ')[0])).slice(0, 8))));
}
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0); process.exit(0);
