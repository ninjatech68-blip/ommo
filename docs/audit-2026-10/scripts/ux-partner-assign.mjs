// Follow-up: assign the audit resource to audit.partner from the PARTNER page, then sign in as the partner and download.
// Private server only. Usage: node ... <base> <adminEmail> <adminPw> <partnerPw>
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const [BASE, EMAIL, PW, PPW] = process.argv.slice(2);
if (BASE.includes(':4173')) throw new Error('private server only');
const OUT = 'docs/audit-2026-10/shots/ux';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const out = {};
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage();
await p.goto(BASE + '/admin/login'); await p.fill('#email', EMAIL); await p.fill('#password', PW); await p.click('button[type=submit]'); await p.waitForLoadState('load');
await p.goto(BASE + '/admin/partners'); await p.screenshot({ path: `${OUT}/admin-50b-partners-list.png`, fullPage: true });
await p.click('main a:has-text("Audit Partner")'); await p.waitForLoadState('load');
const t0 = Date.now();
await p.locator('input[name=resources]').first().check();
await p.locator('main form button[type=submit]:has-text("Save partner")').click(); await p.waitForLoadState('load');
out.assign = { ms: Date.now() - t0, notice: await p.locator('.notice').first().textContent().catch(() => null) };
await p.screenshot({ path: `${OUT}/admin-55-partner-assigned.png`, fullPage: true });
const pc = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }); const q = await pc.newPage();
await q.goto(BASE + '/partner-access/'); await q.fill('input[name=username]', 'audit.partner'); await q.fill('input[name=password]', PPW);
await q.locator('form button[type=submit]').first().click(); await q.waitForLoadState('load');
await q.screenshot({ path: `${OUT}/partner-02-home.png`, fullPage: true });
out.home = (await q.evaluate(() => document.body.innerText)).slice(0, 800);
const dl = q.locator('a[href^="/partner/r/"]').first();
if (await dl.count()) { const [d] = await Promise.all([q.waitForEvent('download', { timeout: 8000 }).catch(() => null), dl.click()]); out.download = d ? d.suggestedFilename() : 'no download event'; }
await q.setViewportSize({ width: 390, height: 844 }); await q.reload(); await q.screenshot({ path: `${OUT}/partner-03-home-m390.png`, fullPage: true });
await p.goto(BASE + '/admin/partner-access-log'); await p.screenshot({ path: `${OUT}/admin-56-access-log.png`, fullPage: false });
out.log = await p.evaluate(() => [...document.querySelectorAll('main tbody tr')].slice(0, 6).map((r) => r.innerText.replace(/\s+/g, ' ')));
await b.close(); writeFileSync('docs/audit-2026-10/scripts/ux-partner-results.json', JSON.stringify(out, null, 2)); console.log(JSON.stringify(out, null, 1));
