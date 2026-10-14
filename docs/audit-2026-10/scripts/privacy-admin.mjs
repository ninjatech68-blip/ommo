// Privacy audit (05), admin side. PRIVATE instance only (own DATA_DIR copy).
// Usage: node docs/audit-2026-10/scripts/privacy-admin.mjs <privateBase> <privateDataDir> <email> <oneTimePassword>
import { chromium } from 'playwright-core';
import { writeFileSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { openDb } from '../../../server/db.mjs';
import { importLeadsJsonl, runRetention } from '../../../server/lead-store.mjs';

const [BASE, DATA, EMAIL, OTP] = process.argv.slice(2);
const R = {};
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await browser.newContext({ acceptDownloads: true });
const page = await ctx.newPage();
await page.goto(BASE + '/admin/login');
await page.fill('#email', EMAIL); await page.fill('#password', OTP);
await page.click('form:has(#email) button[type=submit]');
await page.waitForLoadState('networkidle');
const NEWPW = 'Audit-Privacy-Check-2026!x';
if (page.url().includes('/admin/account')) {
  await page.fill('[name=current]', OTP); await page.fill('[name=password]', NEWPW); await page.fill('[name=confirm]', NEWPW);
  await page.click('form:has([name=current]) button[type=submit]'); await page.waitForLoadState('networkidle');
  if (page.url().includes('/admin/login')) { await page.fill('#email', EMAIL); await page.fill('#password', NEWPW); await page.click('button[type=submit]'); await page.waitForLoadState('networkidle'); }
}
R.sessionCookies = (await ctx.cookies()).map((c) => ({ name: c.name, httpOnly: c.httpOnly, sameSite: c.sameSite, secure: c.secure, expires: c.expires }));

// DSAR-style lookup: search by a data subject's email
await page.goto(BASE + '/admin/leads?q=audit-pharma.example');
R.searchByEmail = await page.$eval('[role=status]', (e) => e.textContent.trim());
// Subject-access export: filtered CSV
const resp = await ctx.request.get(BASE + '/admin/leads.csv?q=a.tester%40audit-pharma.example');
const csv = await resp.text();
R.csvHeaders = resp.headers()['content-disposition'];
R.csvColumns = csv.split('\r\n')[0].replace(/^\uFEFF/, '').split(',');
R.csvRows = csv.trim().split('\r\n').length - 1;
R.csvContainsPHI = /MRN 12345/.test(csv);
R.csvOmits = ['userAgent', 'referer', 'consent timestamp'].filter((k) => !csv.includes(k));
// Lead detail page: what an editor sees
await page.goto(BASE + '/admin/leads?q=a.tester%40audit-pharma.example');
await page.click('tbody a');
R.detailSections = await page.$$eval('main h2', (hs) => hs.map((h) => h.textContent.trim()));
R.detailHasUA = (await page.content()).includes('HeadlessChrome');
// Audit log view exists?
const audit = await ctx.request.get(BASE + '/admin/audit');
R.auditPage = audit.status();
await browser.close();

// Erasure vs the leads.jsonl backup: delete an imported lead, then change the file's mtime (as a copy,
// restore or redeploy would) and run the start-up import again.
const repo = openDb({ dataDir: DATA });
const imported = repo.db.prepare("SELECT id, reference FROM leads WHERE imported_from = 'leads.jsonl' LIMIT 1").get();
if (imported) {
  repo.leads.delete(imported.id);
  R.erasedRef = imported.reference;
  R.presentAfterDelete = !!repo.db.prepare('SELECT 1 FROM leads WHERE reference = ?').get(imported.reference);
  const f = join(DATA, 'leads.jsonl'); const t = new Date(); utimesSync(f, t, t);
  R.reimport = importLeadsJsonl(repo, DATA);
  R.presentAfterReimport = !!repo.db.prepare('SELECT 1 FROM leads WHERE reference = ?').get(imported.reference);
}
// Retention scope: which stores does the job touch?
const before = { audit: repo.audit.count(), access: repo.db.prepare('SELECT COUNT(*) n FROM partner_access_log').get().n };
repo.settings.set('lead_retention_days', '1');
R.retention = runRetention(repo, { now: Date.now() + 400 * 86400000 });
R.afterRetention = { leadsLeft: repo.db.prepare('SELECT COUNT(*) n FROM leads').get().n, auditRows: repo.audit.count(), auditBefore: before.audit, accessLogBefore: before.access, accessLogAfter: repo.db.prepare('SELECT COUNT(*) n FROM partner_access_log').get().n };
R.lastAuditDiff = repo.db.prepare("SELECT diff_json FROM audit_log WHERE action = 'leads.retention' ORDER BY id DESC LIMIT 1").get()?.diff_json?.slice(0, 300);
repo.close();
writeFileSync('docs/audit-2026-10/scripts/privacy-admin-results.json', JSON.stringify(R, null, 2));
console.log(JSON.stringify(R, null, 2));
