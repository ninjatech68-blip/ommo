// Re-audit: partner sign-in with the one-time password, choose a password, save storage state.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
const BASE = 'http://127.0.0.1:4247'; const ST = 'docs/reaudit-2026-10/scripts/.state';
const otp = readFileSync(`${ST}/partner-pw.txt`, 'utf8').trim(); const NEW = 'audit partner passphrase 2026';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const c = await b.newContext(); const p = await c.newPage();
await p.goto(`${BASE}/partner-access/`);
await p.fill('#pa-username', 'audit-partner'); await p.fill('#pa-password', otp);
await p.click('form[data-partner-signin] button[type=submit]');
console.log('at', p.url());
await p.fill('#p-current', otp); await p.fill('#p-password', NEW); await p.fill('#p-confirm', NEW);
await p.click('form.form button[type=submit]'); console.log('after', p.url());
writeFileSync(`${ST}/partner-pw.txt`, NEW);
await c.storageState({ path: `${ST}/partner.json` }); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
