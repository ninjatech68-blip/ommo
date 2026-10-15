// Re-create admin and partner sessions on the throwaway server (sessions idle out after 30 min).
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
const BASE = 'http://127.0.0.1:4247'; const ST = 'docs/reaudit-2026-10/scripts/.state';
setTimeout(() => process.exit(2), 90000);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const c = await b.newContext(); const p = await c.newPage();
await p.goto(`${BASE}/admin/login`); await p.fill('#email', 'audit@oco.local'); await p.fill('#password', 'audit a11y passphrase 2026'); await p.click('button[type=submit]');
console.log('admin', p.url()); await c.storageState({ path: `${ST}/admin.json` });
const c2 = await b.newContext(); const q = await c2.newPage();
await q.goto(`${BASE}/partner-access/`); await q.fill('#pa-username', 'audit-partner'); await q.fill('#pa-password', readFileSync(`${ST}/partner-pw.txt`, 'utf8').trim()); await q.click('form[data-partner-signin] button[type=submit]');
console.log('partner', q.url()); await c2.storageState({ path: `${ST}/partner.json` });
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
