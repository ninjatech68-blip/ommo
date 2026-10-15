// Re-audit EN 11.7 / 1.4.11: emulate forced-colors: active; check focus outline survives on a public field,
// the hero CTA and an admin field, and screenshot the home hero and the consent bar.
import { chromium } from 'playwright-core';
setTimeout(() => process.exit(2), 90000);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const c = await b.newContext({ viewport: { width: 1280, height: 800 }, forcedColors: 'active', reducedMotion: 'reduce' });
const p = await c.newPage();
const ring = () => p.evaluate(() => { const cs = getComputedStyle(document.activeElement); return `${document.activeElement.tagName} outline ${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`; });
await p.goto('http://127.0.0.1:4247/'); await p.waitForTimeout(500);
await p.screenshot({ path: 'docs/reaudit-2026-10/a11y-shots/forced-colors-home.png' });
for (let i = 0; i < 3; i++) await p.keyboard.press('Tab'); console.log('home tab3', await ring());
await p.goto('http://127.0.0.1:4247/contact/'); await p.focus('#expert-company'); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); console.log('contact field', await ring());
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
