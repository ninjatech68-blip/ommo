import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const [w, h] of [[1536, 730], [1440, 760], [1920, 950], [1280, 600]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto('http://127.0.0.1:4173/how-we-work/', { waitUntil: 'networkidle' });
  const r = await p.evaluate(() => {
    const pin = document.querySelector('.xp__pin'), hdr = document.querySelector('.hdr'), svg = document.querySelector('.xp__sheet svg'), cap = document.querySelector('.xp__sheet .bp__cap, .xp__sheet figcaption');
    const kids = [...pin.children].map((c) => `${c.className.split(' ')[0]}:${Math.round(c.getBoundingClientRect().height)}`);
    return { pinH: Math.round(pin.getBoundingClientRect().height), hdr: Math.round(hdr.getBoundingClientRect().height), svgH: Math.round(svg.getBoundingClientRect().height), capH: cap ? Math.round(cap.getBoundingClientRect().height) : 0, kids };
  });
  console.log(`${w}x${h}`, JSON.stringify(r), 'fits:', r.pinH <= h - r.hdr);
  await p.close();
}
await b.close();
