// Re-audit: eye-check the two pixel-contrast "fails" (badge text at 390 px) by element screenshot + computed colours.
import { chromium } from 'playwright-core';
setTimeout(() => process.exit(2), 60000);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
await c.addInitScript(() => { try { localStorage.setItem('oco-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })); } catch {} });
const p = await c.newPage();
for (const [path, sel, name] of [['/about/', '.badge:nth-child(4)', 'about-badge-390'], ['/trust/', '.badge:nth-child(2)', 'trust-badge-390']]) {
  await p.goto('http://127.0.0.1:4247' + path); const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded();
  console.log(path, await l.evaluate((e) => [...e.querySelectorAll('*')].filter((x) => x.children.length === 0 && x.textContent.trim()).map((x) => `${x.className}: ${getComputedStyle(x).color} on ${getComputedStyle(e).backgroundColor}`).join(' | ')));
  await l.screenshot({ path: `docs/reaudit-2026-10/a11y-shots/${name}.png` });
}
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
