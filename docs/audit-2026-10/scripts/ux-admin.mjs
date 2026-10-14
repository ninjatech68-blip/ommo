// UX audit of the admin and partner portal, run against a PRIVATE server
// (DATA_DIR = temp copy of oco.db, SITE_DIR = docs/audit-2026-10/.ux-site).
// Usage: node docs/audit-2026-10/scripts/ux-admin.mjs <base> <email> <one-time-password>
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';

const [BASE = 'http://127.0.0.1:4391', EMAIL, OTP] = process.argv.slice(2);
if (BASE.includes(':4173')) throw new Error('never run this against the live server');
const OUT = 'docs/audit-2026-10/shots/ux';
const NEWPW = 'Audit-throwaway-2026!x';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
ctx.setDefaultTimeout(300000); ctx.setDefaultNavigationTimeout(300000);
const page = await ctx.newPage();
const log = { tasks: {} };
let task = null; let actions = 0; let t0 = 0;
const start = (name) => { task = name; actions = 0; t0 = Date.now(); log.tasks[name] = { steps: [] }; };
const act = async (label, fn) => { actions++; const s = Date.now(); await fn(); await page.waitForLoadState('load'); log.tasks[task].steps.push({ n: actions, label, ms: Date.now() - s, url: page.url().replace(BASE, '') }); };
const state = async () => page.evaluate(() => ({
  h1: document.querySelector('h1')?.textContent.trim(),
  notices: [...document.querySelectorAll('.notice, [role=status], [role=alert], .error-summary, .flash')].map((n) => n.textContent.trim().replace(/\s+/g, ' ').slice(0, 220)),
  fieldErrors: [...document.querySelectorAll('.field__error')].map((n) => n.textContent.trim().slice(0, 140)),
  focused: document.activeElement?.tagName + (document.activeElement?.id ? '#' + document.activeElement.id : ''),
  nav: [...document.querySelectorAll('header nav a, nav a')].map((a) => a.textContent.trim()).filter(Boolean).slice(0, 20),
}));
const end = async (extra = {}) => { Object.assign(log.tasks[task], { actions, totalMs: Date.now() - t0, end: await state(), ...extra }); };
const shot = (n, full = true) => page.screenshot({ path: `${OUT}/admin-${n}.png`, fullPage: full });

// 0. first sign-in + forced password change
start('signin');
await page.goto(BASE + '/admin/');
await shot('00-login', false);
const PW = process.env.AUDIT_PW || OTP;
await act('fill email+password, submit', async () => { await page.fill('#email', EMAIL); await page.fill('#password', PW); await page.click('button[type=submit]'); });
if (!page.url().includes('/admin/account')) { await page.goto(BASE + '/admin/login'); }
await shot('01-forced-password');
log.tasks.signin.forcedPage = await state();
if (page.url().includes('/admin/account')) {
// error prevention: weak password
await act('submit weak new password', async () => { await page.fill('#f_current', OTP); await page.fill('#f_password', 'short'); await page.fill('#f_confirm', 'short'); await page.click('main button[type=submit]'); });
log.tasks.signin.weakPw = await state();
await shot('02-weak-password-error');
await act('submit strong new password', async () => { await page.fill('#f_current', OTP); await page.fill('#f_password', NEWPW); await page.fill('#f_confirm', NEWPW); await page.click('main button[type=submit]'); });
}
await end();
await shot('03-dashboard');
log.dashboard = await page.evaluate(() => document.querySelector('main').innerText.slice(0, 2500));

// 1. edit a case figure (run 1/2 changed the VALUE and found that publishing is then blocked; this run restores
// the original value 9% and edits the LABEL, the publishable path)
start('editFigure');
await act('nav: Case studies', async () => { await page.click('a[href="/admin/cases"]'); });
await shot('10-cases-list');
await act('search cardiovascular', async () => { await page.fill('#q', 'cardiovascular'); await page.press('#q', 'Enter'); });
await act('open case', async () => { await page.click('main table a[href^="/admin/cases/"]'); });
await shot('11-case-edit');
const caseUrl = page.url().split('?')[0];
const before = await page.inputValue('#fig_value_0');
const beforeLabel = await page.inputValue('#fig_label_0');
log.tasks.editFigure.before = { value: before, label: beforeLabel };
log.tasks.editFigure.formSize = await page.evaluate(() => ({ fields: document.querySelectorAll('main form input:not([type=hidden]), main form textarea, main form select').length, groups: document.querySelectorAll('main .group').length, height: document.documentElement.scrollHeight, figTop: Math.round(document.querySelector('#fig_value_0').getBoundingClientRect().top + scrollY), saveButtons: [...document.querySelectorAll('main button[type=submit], main button:not([type])')].map((b) => b.textContent.trim()), sticky: [...document.querySelectorAll('main *')].filter((e) => ['sticky','fixed'].includes(getComputedStyle(e).position)).map((e) => e.className.toString()) }));
await act('blank the value and label, save (error path)', async () => { await page.fill('#fig_value_0', ''); await page.fill('#fig_label_0', ''); await page.locator('main form button[type=submit]').first().click(); });
log.tasks.editFigure.blankResult = await state();
await shot('12-case-blank-figure');
await page.goto(caseUrl);
await act('restore value 9%, edit label, save', async () => { await page.fill('#fig_value_0', '9%'); await page.fill('#fig_label_0', beforeLabel.replace(/ (audit)$/, '') + ' (audit)'); await page.locator('main form button[type=submit]').first().click(); });
log.tasks.editFigure.afterState = await state();
log.tasks.editFigure.after = { value: await page.inputValue('#fig_value_0'), label: await page.inputValue('#fig_label_0') };
await end();
await shot('13-case-saved');
await page.screenshot({ path: OUT + '/admin-13b-case-saved-top.png' });

// 2. publish (preview first)
start('publish');
await act('nav: Publish', async () => { await page.click('a[href="/admin/publish"]'); });
await shot('20-publish-pending');
log.tasks.publish.pending = await page.evaluate(() => document.querySelector('main').innerText.slice(0, 2000));
const tp = Date.now();
await act('Build preview', async () => { await page.click('form[action="/admin/publish/preview"] button'); });
log.tasks.publish.previewMs = Date.now() - tp;
log.tasks.publish.afterPreview = await state();
await shot('21-preview-built');
const prevLink = await page.locator('a[href^="/admin/preview"]').first().getAttribute('href').catch(() => null);
log.tasks.publish.previewLink = prevLink;
if (prevLink) { const pp = await ctx.newPage(); await pp.goto(BASE + prevLink); await pp.screenshot({ path: OUT + '/admin-22-preview-site.png' }); log.tasks.publish.previewTitle = await pp.title(); await pp.close(); }
log.tasks.publish.blocked = await page.locator('form[action="/admin/publish"] button[type=submit]').isDisabled();
const tpub = Date.now();
if (!log.tasks.publish.blocked) await act('Publish', async () => { await page.fill('#note', 'UX audit label edit'); await page.locator('form[action="/admin/publish"] button[type=submit]').click(); });
log.tasks.publish.publishMs = Date.now() - tpub;
await end();
await shot('23-published');
// second release so a rollback target exists
await page.goto(caseUrl);
await page.fill('#fig_label_0', beforeLabel.replace(/ (audit)$/, '')); await page.locator('main form button[type=submit]').first().click(); await page.waitForLoadState('load');
await page.goto(BASE + '/admin/publish');
if (!(await page.locator('form[action="/admin/publish"] button[type=submit]').isDisabled())) { await page.locator('form[action="/admin/publish"] button[type=submit]').click(); await page.waitForLoadState('load'); }
await shot('24-two-releases');

// 3. roll back
start('rollback');
const rb = page.locator('form[action="/admin/publish/rollback"] button').first();
log.tasks.rollback.available = await rb.count();
if (await rb.count()) {
  await act('click Roll back (arms confirm)', async () => { await rb.click(); });
  log.tasks.rollback.armedLabel = await rb.textContent();
  await page.screenshot({ path: `${OUT}/admin-30-rollback-armed.png` });
  await act('click again to confirm', async () => { await rb.click(); });
}
await end();
await shot('31-rolled-back');

// 4. triage a lead
start('lead');
await act('nav: Leads', async () => { await page.click('a[href="/admin/leads"]'); });
await shot('40-leads');
log.tasks.lead.list = await page.evaluate(() => ({ rows: document.querySelectorAll('main table tbody tr').length, filters: [...document.querySelectorAll('main form label')].map((l) => l.textContent.trim()), cols: [...document.querySelectorAll('main table th')].map((t) => t.textContent.trim()) }));
const leadLink = page.locator('main table a[href^="/admin/leads/"]').first();
if (await leadLink.count()) {
  await act('open lead', async () => { await leadLink.click(); });
  await shot('41-lead-detail');
  log.tasks.lead.detail = await page.evaluate(() => ({ h: [...document.querySelectorAll('main h2')].map((h) => h.textContent.trim()), height: document.documentElement.scrollHeight, statusControl: document.querySelector('form[action$="/status"]')?.innerText.replace(/\s+/g, ' ').slice(0, 200) }));
  const statusForm = page.locator('form[action$="/status"]');
  if (await statusForm.locator('select').count()) await act('set status contacted + save', async () => { await statusForm.locator('select').selectOption('contacted'); await statusForm.locator('button').first().click(); });
  else await act('click Contacted', async () => { await statusForm.locator('button[value="contacted"]').click(); });
  log.tasks.lead.afterStatus = await state();
  await act('add note + save', async () => { await page.fill('form[action$="/notes"] textarea', 'UX audit test note (throwaway server).'); await page.locator('form[action$="/notes"] button').click(); });
  // delete button behaviour (do not click twice)
  log.tasks.lead.deleteConfirm = await page.locator('form[action$="/delete"] button').getAttribute('data-confirm').catch(() => null);
}
await end();
await shot('42-lead-triaged');

// 5. partner + file
start('partner');
await act('nav: Partners', async () => { await page.click('a[href="/admin/partners"]'); });
await shot('50-partners');
await act('New partner', async () => { await page.click('a[href="/admin/partners/new"]'); });
await act('submit empty (error path)', async () => { await page.locator('main form button[type=submit]').click(); });
log.tasks.partner.emptyErrors = await state();
await shot('51-partner-errors');
await act('fill + create', async () => { await page.fill('#f_name', 'Audit Partner'); await page.fill('#f_organisation', 'Audit Org'); await page.fill('#f_username', 'audit.partner'); await page.locator('main form button[type=submit]').click(); });
const pwText = await page.evaluate(() => document.querySelector('main').innerText);
const partnerPw = (pwText.match(/\b[A-Za-z0-9]{20}\b/) || [])[0];
log.tasks.partner.passwordShown = !!partnerPw;
log.tasks.partner.afterCreate = await state();
await shot('52-partner-created');
await act('nav: Partner resources', async () => { await page.click('a[href="/admin/partner-resources"]'); });
await act('New resource', async () => { await page.click('a[href="/admin/partner-resources/new"]'); });
await shot('53-resource-new');
const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
await act('fill, attach pdf, tick partner, add', async () => {
  await page.fill('#f_title', 'Audit capabilities deck');
  await page.selectOption('#f_type', { index: 0 });
  await page.check('input[name=kind][value=file]');
  await page.setInputFiles('#f_file', { name: 'audit.pdf', mimeType: 'application/pdf', buffer: pdf });
  await page.locator('input[name=partners]').last().check();
  await page.locator('main form button[type=submit]').click();
});
log.tasks.partner.afterResource = await state();
await end();
await shot('54-resource-created');

// 6. partner portal
const pctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const pp = await pctx.newPage();
log.partnerPortal = {};
await pp.goto(BASE + '/partner-access/');
await pp.screenshot({ path: `${OUT}/partner-00-access.png`, fullPage: true });
await pp.fill('input[name=username]', 'audit.partner'); await pp.fill('input[name=password]', 'wrong-password-1');
await pp.locator('form button[type=submit]').first().click(); await pp.waitForLoadState('load');
log.partnerPortal.wrongPw = { url: pp.url().replace(BASE, ''), text: (await pp.evaluate(() => document.querySelector('main')?.innerText || document.body.innerText)).slice(0, 400) };
await pp.screenshot({ path: `${OUT}/partner-01-wrong-password.png`, fullPage: true });
if (partnerPw) {
  await pp.fill('input[name=username]', 'audit.partner'); await pp.fill('input[name=password]', partnerPw);
  await pp.locator('form button[type=submit]').first().click(); await pp.waitForLoadState('load');
  log.partnerPortal.home = { url: pp.url().replace(BASE, ''), text: (await pp.evaluate(() => document.body.innerText)).slice(0, 1200) };
  await pp.screenshot({ path: `${OUT}/partner-02-home.png`, fullPage: true });
  const dl = pp.locator('a[href^="/partner/r/"]').first();
  if (await dl.count()) { const [d] = await Promise.all([pp.waitForEvent('download', { timeout: 8000 }).catch(() => null), dl.click()]); log.partnerPortal.download = d ? d.suggestedFilename() : 'no download event'; }
  await pp.setViewportSize({ width: 390, height: 844 }); await pp.reload();
  await pp.screenshot({ path: `${OUT}/partner-03-home-m390.png`, fullPage: true });
}
await pctx.close();

// 7. admin on narrow screens + audit log
for (const [n, path] of [['60-dashboard', '/admin'], ['61-cases', '/admin/cases'], ['62-leads', '/admin/leads'], ['63-publish', '/admin/publish']]) {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto(BASE + path);
  const hs = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  (log.mobile ||= {})[path] = { hScroll: hs };
  await shot(`${n}-m390`, false);
  await page.setViewportSize({ width: 1366, height: 625 }); await page.goto(BASE + path);
  await shot(`${n}-l1366`, false);
}
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(BASE + '/admin/audit'); await shot('70-audit-log', false);
log.audit = await page.evaluate(() => [...document.querySelectorAll('main table tbody tr')].slice(0, 12).map((r) => r.innerText.replace(/\s+/g, ' ').slice(0, 200)));
// session-expiry behaviour: POST with no session
const r = await (await fetch(BASE + '/admin/leads/0000000000000000/notes', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: BASE }, body: 'notes=x' })).text();
log.expiredPost = r.slice(0, 200);
await browser.close();
writeFileSync('docs/audit-2026-10/scripts/ux-admin-results.json', JSON.stringify(log, null, 2));
console.log('done');
