// Re-audit 2.2.1: simulate a session ending (delete the throwaway session rows), Save an unsaved edit,
// then sign in from the 401 page and check the edit comes back. Throwaway DATA_DIR only.
import { chromium } from 'playwright-core';
import { DatabaseSync } from 'node:sqlite';
const BASE = 'http://127.0.0.1:4247'; const ST = 'docs/reaudit-2026-10/scripts/.state'; const DB = process.argv[2];
setTimeout(() => { console.log('GLOBAL TIMEOUT'); process.exit(2); }, 120000);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const ctx = await b.newContext({ storageState: `${ST}/admin.json`, viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage();
await p.goto(BASE + '/admin/content/services/campaign-operations');
const f = p.locator('textarea').first(); const name = await f.getAttribute('name'); const before = await f.inputValue(); await f.fill(before + ' UNSAVED-EDIT');
const db = new DatabaseSync(DB); db.exec(`DELETE FROM sessions WHERE user_id = (SELECT id FROM users WHERE email='audit@oco.local')`); db.close();
const [resp] = await Promise.all([p.waitForNavigation().catch(() => null), p.click('.sticky-save button')]);
await p.waitForTimeout(500);
console.log('submit after idle-out -> status', resp && resp.status(), 'ctype', resp && resp.headers()['content-type'], 'url', p.url());
console.log('page text:', (await p.textContent('main, body')).replace(/\s+/g, ' ').trim().slice(0, 300));
console.log('h1:', await p.textContent('h1').catch(() => '-'), '| title:', await p.title());
await p.click('a[href^="/admin/login"]'); await p.waitForLoadState();
console.log('login page note:', (await p.textContent('main, body')).replace(/\s+/g, ' ').match(/[^.]*(changes|kept)[^.]*\./i)?.[0]);
await p.fill('#email', 'audit@oco.local'); await p.fill('#password', 'audit a11y passphrase 2026'); await p.click('button[type=submit]');
await p.waitForLoadState(); await p.waitForTimeout(1500);
console.log('after sign-in url', p.url());
console.log('edit restored:', await p.locator(`textarea[name="${name}"]`).inputValue().then((v) => v.includes('UNSAVED-EDIT')).catch((e) => 'n/a ' + e.message));
console.log('restore notice:', await p.evaluate(() => { const e = document.querySelector('[role=status],[role=alert],.flash'); return e ? e.outerHTML.slice(0, 250) : '-'; }), 'focus', await p.evaluate(() => document.activeElement.outerHTML.slice(0, 120)));
await ctx.storageState({ path: `${ST}/admin.json` });
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
