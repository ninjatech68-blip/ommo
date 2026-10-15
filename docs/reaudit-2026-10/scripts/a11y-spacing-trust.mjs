// Re-audit: which element inside /trust/ hero overflows under the WCAG 1.4.12 text-spacing override at 390 px.
import { chromium } from 'playwright-core';
const SPACING = '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important} p{margin-bottom:2em!important}';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const c = await b.newContext({ viewport: { width: Number(process.argv[3] || 390), height: 844 }, bypassCSP: true });
await c.addInitScript(() => { try { localStorage.setItem('oco-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })); } catch {} });
const p = await c.newPage(); await p.goto('http://127.0.0.1:4247' + (process.argv[2] || '/trust/')); await p.waitForTimeout(400);
await p.addStyleTag({ content: SPACING }); await p.waitForTimeout(300);
console.log(await p.evaluate(() => { const s = document.querySelector('section.phero'); const vw = s.getBoundingClientRect().right; return [...s.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > vw + 1).slice(0, 8).map((e) => `${e.tagName}.${e.className} right=${Math.round(e.getBoundingClientRect().right)} vw=${Math.round(vw)} "${(e.innerText||'').slice(0,40)}"`); }));
await p.locator('section.phero').screenshot({ path: 'docs/reaudit-2026-10/a11y-shots/trust-phero-spacing-390.png' });
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
