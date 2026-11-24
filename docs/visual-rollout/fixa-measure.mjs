// Squad A: smallest rendered label per kit drawing (font-size x SVG scale). Usage: node fixa-measure.mjs [base] [width]
import { chromium } from 'playwright-core';
const BASE = process.argv[2] || 'http://127.0.0.1:4195';
const W = +(process.argv[3] || 1440);
const PAGES = ['/what-we-do/campaign-operations/', '/what-we-do/marketing-operations/', '/what-we-do/omnichannel-strategy-orchestration/', '/what-we-do/omnichannel-activation/', '/what-we-do/media-planning-operations/', '/ai/', '/eventops/', '/how-we-work/', ...(process.env.EXTRA ? process.env.EXTRA.split(',') : [])];
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: W, height: 900 }, reducedMotion: 'reduce' });
for (const u of PAGES) {
  await p.goto(BASE + u, { waitUntil: 'load' });
  const r = await p.evaluate(() => [...document.querySelectorAll('svg.k-svg')].filter((s) => s.getBoundingClientRect().width > 0).map((s) => {
    const sc = s.getBoundingClientRect().width / s.viewBox.baseVal.width;
    let min = 99, which = '';
    for (const t of s.querySelectorAll('text')) { const fs = parseFloat(getComputedStyle(t).fontSize) * sc; if (fs < min) { min = fs; which = t.getAttribute('class') + ' "' + t.textContent.slice(0, 24) + '"'; } }
    return `scale ${sc.toFixed(3)} min ${min.toFixed(1)}px ${which}`;
  }));
  console.log(u, JSON.stringify(r));
}
await b.close();
