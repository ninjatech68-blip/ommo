import { chromium } from 'playwright-core';
const [base, tag] = [process.argv[2], process.argv[3]];
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const w of [1440, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
  await p.goto(base + '/contact/', { waitUntil: 'load' });
  await p.evaluate(() => { const c = document.querySelector('[data-consent-banner], .consent'); if (c) c.remove(); });
  await p.screenshot({ path: `docs/visual-rollout/shots-contact/${tag}-${w}.png`, fullPage: true });
  await p.close();
}
await b.close();
