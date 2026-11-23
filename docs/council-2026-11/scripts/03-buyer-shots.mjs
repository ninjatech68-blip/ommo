import { chromium } from 'playwright-core';
const base = 'http://127.0.0.1:4190';
const out = 'docs/council-2026-11/shots-buyer';
const pages = { home: '/', 'how-we-work': '/how-we-work/', 'strategy': '/what-we-do/omnichannel-strategy-orchestration/', lifecycle: '/what-we-do/lifecycle-optimization/', 'campaign-ops': '/what-we-do/campaign-operations/', 'case-hub': '/case-studies/', 'case-urology': '/case-studies/urology-whitespace-primary-care/', 'case-respiratory': '/case-studies/white-space-npp-mature-respiratory/', 'case-event': '/case-studies/integrated-hcp-event-framework/', 'case-vendor': '/case-studies/mid-year-vendor-transition/' };
const only = process.argv[2];
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const w of [1440, 390]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  for (const [k, path] of Object.entries(pages)) {
    if (only && !only.split(',').includes(k)) continue;
    await p.goto(base + path, { waitUntil: 'load', timeout: 30000 });
    const rej = p.getByRole('button', { name: 'Reject' }); if (await rej.isVisible().catch(() => false)) await rej.click();
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } window.scrollTo(0, 0); });
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/${k}--${w}.png`, fullPage: true });
    const proof = p.locator('.proof, [class*=proof-card], .pcard').first();
    if (w === 1440 && await proof.count()) { try { await proof.scrollIntoViewIfNeeded(); await proof.screenshot({ path: `${out}/zoom-${k}-proof.png` }); } catch {} }
  }
  await ctx.close();
}
await b.close();
console.log('ok');
