// Re-audit: screenshot the keyboard-focused hero CTA on / (light ring on a dark ground).
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
await c.addInitScript(() => { try { localStorage.setItem('oco-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })); } catch {} });
const p = await c.newPage(); await p.goto('http://127.0.0.1:4247/'); await p.waitForTimeout(500);
await p.evaluate(() => { const a = document.querySelector('main a.btn'); const all = [...document.querySelectorAll('a[href],button')].filter((e) => e.getClientRects().length); all[all.indexOf(a) - 1].focus(); });
await p.keyboard.press('Tab'); await p.waitForTimeout(400);
const r = await p.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, t: document.activeElement.textContent.trim() }; });
console.log(r);
await p.screenshot({ path: 'docs/reaudit-2026-10/a11y-shots/home-hero-cta-focus.png', clip: { x: r.x - 30, y: r.y - 30, width: r.w + 60, height: r.h + 60 } });
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
