import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (let i = 0; i < 40; i++) { try { await fetch('http://127.0.0.1:4191/readyz'); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
for (const [name, path] of [['service', '/what-we-do/campaign-operations/'], ['home', '/'], ['hww', '/how-we-work/']]) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await p.goto('http://127.0.0.1:4191' + path, { waitUntil: 'load' });
  await p.evaluate(() => document.querySelectorAll('[data-consent-banner], .consent').forEach((e) => e.remove()));
  await p.screenshot({ fullPage: true, path: `docs/visual-rollout/shots-type/${name}-1440.png`, clip: { x: 0, y: name === 'home' ? 900 : 0, width: 1440, height: 1600 } });
  await p.close();
}
await b.close();
