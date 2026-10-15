// Re-audit: wrong-password sign-in from /partner-access/ - where focus lands, error semantics, username kept.
import { chromium } from 'playwright-core';
setTimeout(() => process.exit(2), 60000);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const p = await (await b.newContext()).newPage();
await p.goto('http://127.0.0.1:4247/partner-access/');
await p.fill('#pa-username', 'audit-partner'); await p.fill('#pa-password', 'wrong-password-x');
await Promise.all([p.waitForNavigation().catch(() => null), p.click('form[data-partner-signin] button[type=submit]')]);
await p.waitForTimeout(800);
console.log('url', p.url());
console.log(await p.evaluate(() => { const e = document.activeElement; const s = document.querySelector('.error-summary,[role=alert]'); const u = document.querySelector('input[autocomplete=username]');
  return { focus: `${e.tagName}.${e.className} "${(e.innerText || '').trim().slice(0, 60)}"`, err: s && `${s.tagName} role=${s.getAttribute('role')} tabindex=${s.getAttribute('tabindex')} "${s.innerText.replace(/\s+/g, ' ').slice(0, 120)}"`, usernameKept: u && u.value }; }));
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
