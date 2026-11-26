// Screen-reader output check: the accessibility snapshot of every kit figure, BEFORE build vs AFTER build,
// at 1440 and 390 px (list closed). Usage: node aria-compare.mjs <beforeUrl> <afterUrl>
import { chromium } from 'playwright-core';
const [A, B] = process.argv.slice(2);
const PAGES = ['/', '/what-we-do/campaign-operations/', '/what-we-do/marketing-operations/', '/what-we-do/media-planning-operations/', '/what-we-do/omnichannel-activation/', '/what-we-do/omnichannel-strategy-orchestration/', '/how-we-work/', '/ai/', '/eventops/'];
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
let same = 0, diff = 0;
for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) for (const path of PAGES) {
  const snaps = [];
  for (const base of [A, B]) {
    const ctx = await b.newContext({ viewport: vp }); const p = await ctx.newPage();
    await p.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 60000 }); await p.waitForTimeout(500);
    const figs = p.locator('figure[data-k-draw]'); const n = await figs.count(); const s = [];
    for (let i = 0; i < n; i++) s.push(await figs.nth(i).ariaSnapshot());
    snaps.push(s.join('\n---\n').replace(/kf-\d+/g, 'kf')); await ctx.close();
  }
  if (snaps[0] === snaps[1]) same++; else { diff++; console.log('DIFF', vp.width, path); }
}
console.log(`aria snapshots identical: ${same}, different: ${diff}`);
await b.close();
