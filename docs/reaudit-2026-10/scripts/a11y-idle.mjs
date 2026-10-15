// Re-audit 2.2.1 / 4.1.3: on a second throwaway server with ADMIN_IDLE_MS=30000, check the idle warning dialog
// (focus, name, live countdown), "Stay signed in", the confirm-button announcement, then the end-of-session dialog.
import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:4248';
setTimeout(() => { console.log('GLOBAL TIMEOUT'); process.exit(2); }, 150000);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const ae = () => p.evaluate(() => { const e = document.activeElement; return `${e.tagName}${e.id ? '#' + e.id : ''} "${(e.innerText || '').trim().slice(0, 40)}"`; });
const status = () => p.evaluate(() => [...document.querySelectorAll('[role=status],[aria-live]')].map((e) => `${e.getAttribute('role') || ''}/${e.getAttribute('aria-live') || ''}:"${e.textContent.trim().slice(0, 90)}"`).filter((s) => !s.endsWith(':""')).join(' || '));
await p.goto(BASE + '/admin/login'); await p.fill('#email', 'audit@oco.local'); await p.fill('#password', 'audit a11y passphrase 2026'); await p.click('button[type=submit]'); await p.waitForLoadState();
await p.goto(BASE + '/admin/partners/1');
const btn = p.locator('[data-confirm]').first(); await btn.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
console.log('confirm: button text', JSON.stringify(await btn.textContent()), '| live:', await status());
await p.keyboard.press('Tab'); await p.waitForTimeout(200); console.log('confirm after blur: text', JSON.stringify(await btn.textContent()));
await p.goto(BASE + '/admin/content/services/campaign-operations'); await p.locator('textarea').first().fill('dirty edit');
await p.waitForSelector('dialog[open]', { timeout: 40000 });
console.log('warning dialog:', await p.evaluate(() => { const d = document.querySelector('dialog[open]'); return `modal=${d.matches(':modal')} labelledby=${d.getAttribute('aria-labelledby')}->"${document.getElementById(d.getAttribute('aria-labelledby'))?.textContent.trim()}" describedby=${d.getAttribute('aria-describedby')}`; }), '| focus', await ae());
await p.waitForTimeout(2500); console.log('  live:', await status());
await p.keyboard.press('Enter'); await p.waitForTimeout(800);
console.log('after Stay signed in: dialog open', await p.evaluate(() => !!document.querySelector('dialog[open]')), '| focus', await ae(), '| live:', await status());
await p.waitForSelector('dialog[open]', { timeout: 40000 });
await p.waitForFunction(() => { const h = document.querySelector('#idle-ended-title'); return h && h.offsetParent; }, null, { timeout: 45000 }).catch(() => {});
console.log('ended:', await p.evaluate(() => (document.querySelector('dialog[open]')?.innerText || '').replace(/\s+/g, ' ').slice(0, 200)), '| focus', await ae());
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
