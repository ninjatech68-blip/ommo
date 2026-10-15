// Accessibility audit setup (throwaway server only): sign in the throwaway admin, change the
// one-time password, create a throwaway partner + link resource, save storage states.
//   node docs/audit-2026-10/scripts/a11y-setup.mjs <otp>
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:4247';
const OUT = 'docs/reaudit-2026-10/scripts/.state';
mkdirSync(OUT, { recursive: true });
const otp = process.argv[2];
const NEWPW = 'audit a11y passphrase 2026';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.goto(`${BASE}/admin/login`);
await page.fill('#email', 'audit@oco.local'); await page.fill('#password', otp || NEWPW);
await page.click('button[type=submit]');
if (new URL(page.url()).pathname === '/admin/account') {
  await page.fill('#f_current', otp); await page.fill('#f_password', NEWPW); await page.fill('#f_confirm', NEWPW);
  await page.click('form.form button[type=submit]');
}
console.log('admin at', page.url());
await ctx.storageState({ path: `${OUT}/admin.json` });
// Partner + resource
await page.goto(`${BASE}/admin/partners/new`);
await page.fill('#f_name', 'Audit Partner'); await page.fill('#f_organisation', 'Audit Org'); await page.fill('#f_username', 'audit-partner');
await page.click('form.form button[type=submit]');
const ppw = (await page.textContent('.secret')).trim();
console.log('partner pw', ppw);
writeFileSync(`${OUT}/partner-pw.txt`, ppw);
await page.goto(`${BASE}/admin/partner-resources/new`);
await page.fill('#f_title', 'Audit demo link'); await page.selectOption('#f_type', 'demo');
await page.check('input[name="kind"][value="link"]');
const urlField = page.locator('input[name="url"], #f_url');
await urlField.first().fill('https://example.com/audit-demo');
await page.locator('label.check', { hasText: 'Audit Partner' }).locator('input').check();
await page.click('form.form button[type=submit]');
console.log('resource at', page.url(), (await page.textContent('main')).slice(0, 200).replace(/\s+/g, ' '));
// Partner sign-in
const pctx = await browser.newContext();
const pp = await pctx.newPage();
await pp.goto(`${BASE}/partner-access/`);
await pp.fill('#pa-username', 'audit-partner'); await pp.fill('#pa-password', ppw);
await pp.click('form[data-partner-signin] button[type=submit]');
console.log('partner at', pp.url());
await pctx.storageState({ path: `${OUT}/partner.json` });
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
