// Private server only: open resource 1, tick audit.partner, save. Records the response.
import { chromium } from 'playwright-core';
const [BASE, EMAIL, PW] = process.argv.slice(2);
if (BASE.includes(':4173')) throw new Error('private server only');
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto(BASE + '/admin/login'); await p.fill('#email', EMAIL); await p.fill('#password', PW); await p.click('button[type=submit]'); await p.waitForLoadState('load');
await p.goto(BASE + '/admin/partner-resources/1');
await p.locator('input[name=partners]').first().check();
const [resp] = await Promise.all([p.waitForResponse((r) => r.request().method() === 'POST'), p.locator('main form button[type=submit]:has-text("Save resource")').click()]);
await p.waitForLoadState('load');
console.log('POST status', resp.status(), 'final', p.url(), (await p.evaluate(() => document.body.innerText)).slice(0, 80));
await p.screenshot({ path: 'docs/audit-2026-10/shots/ux/admin-57-resource-save.png' });
await b.close();
