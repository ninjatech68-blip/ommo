// Re-audit: download dialog keyboard behaviour on a case page (open, initial focus, trap, Esc, focus return).
import { chromium } from 'playwright-core';
setTimeout(() => process.exit(2), 60000);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
await c.addInitScript(() => { try { localStorage.setItem('oco-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })); } catch {} });
const p = await c.newPage(); await p.goto('http://127.0.0.1:4247' + (process.argv[2] || '/case-studies/mid-year-vendor-transition/'));
const ae = () => p.evaluate(() => { const e = document.activeElement; return `${e.tagName}#${e.id} "${(e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 40)}"`; });
const g = p.locator('[data-download-gate]').first(); console.log('gates', await p.locator('[data-download-gate]').count(), 'visible', await g.isVisible());
await g.focus(); const opener = await ae(); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
console.log('opener', opener, '| dialog', await p.evaluate(() => { const d = document.querySelector('dialog[open]'); return d ? `modal=${d.matches(':modal')} label=${d.getAttribute('aria-labelledby')}->"${document.getElementById(d.getAttribute('aria-labelledby'))?.textContent.trim()}"` : 'none'; }), '| focus', await ae());
for (let i = 0; i < 30; i++) await p.keyboard.press('Tab');
console.log('after 30 Tabs inside dialog:', await p.evaluate(() => !!document.activeElement.closest('dialog[open]')));
await p.keyboard.press('Escape'); await p.waitForTimeout(300); console.log('Esc -> focus', await ae());
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
