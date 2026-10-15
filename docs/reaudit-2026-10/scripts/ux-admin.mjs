// UX RE-AUDIT (15 Oct 2026): admin + partner task success on a PRIVATE server with a FRESH DATA_DIR
// (no copy of local-data/oco.db), ADMIN_MFA_REQUIRED=1, SITE_DIR = production build.
// Usage: node docs/reaudit-2026-10/scripts/ux-admin.mjs <base> <email> <one-time-password>
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHmac } from 'node:crypto';

const [BASE = 'http://127.0.0.1:4396', EMAIL, OTP] = process.argv.slice(2);
if (BASE.includes(':4173')) throw new Error('never run this against the live server');
const OUT = 'docs/reaudit-2026-10/shots/ux';
const NEWPW = 'Reaudit-throwaway-2026!ux';
mkdirSync(OUT, { recursive: true });

// RFC 6238 TOTP from a base32 key (same algorithm as server/mfa.mjs)
function b32(s) { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = ''; for (const ch of s.replace(/[\s=]/g, '').toUpperCase()) bits += A.indexOf(ch).toString(2).padStart(5, '0'); const out = []; for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(out); }
function totp(key, t = Date.now()) { const c = Buffer.alloc(8); c.writeBigUInt64BE(BigInt(Math.floor(t / 30000))); const h = createHmac('sha1', b32(key)).update(c).digest(); const o = h[h.length - 1] & 15; return String(((h.readUInt32BE(o) & 0x7fffffff) % 1e6)).padStart(6, '0'); }

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
ctx.setDefaultTimeout(120000); ctx.setDefaultNavigationTimeout(300000);
const page = await ctx.newPage();
const log = { tasks: {}, errors: [] };
let task = null; let actions = 0; let t0 = 0;
const start = (name) => { task = name; actions = 0; t0 = Date.now(); log.tasks[name] = { steps: [] }; };
const act = async (label, fn) => { actions++; const s = Date.now(); const r = await fn(); await page.waitForLoadState('load'); log.tasks[task].steps.push({ n: actions, label, ms: Date.now() - s, url: page.url().replace(BASE, '') }); return r; };
const state = async (p = page) => p.evaluate(() => ({
  status: document.title,
  h1: document.querySelector('h1')?.textContent.trim().replace(/\s+/g, ' '),
  notices: [...document.querySelectorAll('.notice, [role=status], [role=alert], .error-summary, .flash, .progress')].filter((n) => n.textContent.trim()).map((n) => n.textContent.trim().replace(/\s+/g, ' ').slice(0, 260)),
  fieldErrors: [...document.querySelectorAll('.field__error')].map((n) => n.textContent.trim().slice(0, 200)),
  focused: document.activeElement?.tagName + (document.activeElement?.id ? '#' + document.activeElement.id : '') + (document.activeElement?.className ? '.' + String(document.activeElement.className).split(' ')[0] : ''),
}));
const end = async (extra = {}) => { Object.assign(log.tasks[task], { actions, totalMs: Date.now() - t0, end: await state(), ...extra }); };
const shot = (n, full = true, p = page) => p.screenshot({ path: `${OUT}/admin-${n}.png`, fullPage: full });
const save = () => writeFileSync("docs/reaudit-2026-10/scripts/ux-admin-results.json", JSON.stringify(log, null, 2));
const guard = async (name, fn) => { try { await fn(); save(); } catch (e) { log.errors.push({ task: name, error: String(e.message || e).slice(0, 400), url: page.url() }); save(); await shot(`zz-error-${name}`, false).catch(() => {}); } };

// ---- 0. a real lead through the public contact form (fresh DB has none) ----
await guard('publicLead', async () => {
  const p = await ctx.newPage();
  await p.goto(BASE + '/contact/', { waitUntil: 'load' });
  const t = Date.now();
  await p.locator('[data-consent-choice="denied"]').click().catch(() => {});
  await p.check('#expert-topic-0', { force: true });
  await p.fill('#expert-fullName', 'Reaudit Tester');
  await p.fill('#expert-email', 'reaudit.tester@example.com');
  await p.fill('#expert-company', 'Example Pharma (test)');
  await p.selectOption('#expert-role', { index: 1 });
  await p.fill('#expert-message', 'Throwaway UX re-audit lead on a private server. Please ignore.');
  await p.check('#expert-privacy', { force: true });
  await p.waitForTimeout(6000);
  await p.locator('form button[type=submit]').first().click();
  await p.waitForURL(/thanks|contact/, { timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(2500);
  log.publicLead = { ms: Date.now() - t, url: p.url().replace(BASE, ''), text: (await p.evaluate(() => document.querySelector('main')?.innerText || '')).slice(0, 500) };
  await p.screenshot({ path: `${OUT}/public-contact-submitted.png` });
  await p.close();
});

// ---- 1. first sign-in, forced password change, forced two-step enrolment ----
await guard('signin', async () => {
  start('signin');
  await page.goto(BASE + '/admin/');
  await shot('00-login', false);
  await act('fill email + one-time password, submit', async () => { await page.fill('#email', EMAIL); await page.fill('#password', OTP); await page.click('main button[type=submit], button[type=submit]'); });
  log.tasks.signin.afterLogin = await state();
  await shot('01-forced-password');
  if (await page.locator('#f_current').count()) {
    await act('submit weak new password', async () => { await page.fill('#f_current', OTP); await page.fill('#f_password', 'short'); await page.fill('#f_confirm', 'short'); await page.locator('main button[type=submit]').first().click(); });
    log.tasks.signin.weakPw = await state();
    await shot('02-weak-password-error');
    await act('submit strong new password', async () => { await page.fill('#f_current', OTP); await page.fill('#f_password', NEWPW); await page.fill('#f_confirm', NEWPW); await page.locator('main button[type=submit]').first().click(); });
  }
  log.tasks.signin.afterPassword = await state();
  await shot('03-mfa-required');
  const setupBtn = page.locator('form[action="/admin/account/mfa"] button:has-text("Set up")');
  if (await setupBtn.count()) {
    await act('Set up two-step verification', async () => { await setupBtn.click(); });
    await shot('04-mfa-setup');
    const key = (await page.locator('.mono.secret').first().textContent()).trim();
    log.tasks.signin.mfaQr = await page.evaluate(() => !!document.querySelector('main img, main svg, main canvas'));
    log.mfaKeyShownAsText = /^[A-Z2-7 ]{20,}$/.test(key);
    await act('type wrong code (error path)', async () => { await page.fill('#f_code', '000000'); await page.locator('main form button[type=submit]').click(); });
    log.tasks.signin.mfaWrong = await state();
    await act('type code from the app, confirm', async () => { await page.fill('#f_code', totp(key)); await page.locator('main form button[type=submit]').click(); });
    log.tasks.signin.recovery = await state();
    await shot('05-mfa-recovery-codes');
    await act('Continue to the dashboard', async () => { await page.click('a:has-text("Continue to the dashboard")'); });
  }
  await end();
  await shot('06-dashboard');
  log.dashboard = (await page.evaluate(() => document.querySelector('main').innerText)).slice(0, 2500);
});

// ---- 2. edit a case figure ----
let caseUrl = null; let beforeLabel = '';
await guard('editFigure', async () => {
  start('editFigure');
  await act('nav: Case studies', async () => { await page.click('a[href="/admin/cases"]'); });
  await shot('10-cases-list');
  await act('search cardiovascular', async () => { await page.fill('#q', 'cardiovascular'); await page.press('#q', 'Enter'); });
  await act('open case', async () => { await page.click('main table a[href^="/admin/cases/"]'); });
  await page.screenshot({ path: `${OUT}/admin-11-case-edit-top.png` });
  await shot('11-case-edit');
  caseUrl = page.url().split('?')[0];
  const before = await page.inputValue('#fig_value_0');
  beforeLabel = await page.inputValue('#fig_label_0');
  log.tasks.editFigure.before = { value: before, label: beforeLabel };
  log.tasks.editFigure.form = await page.evaluate(() => ({
    fields: document.querySelectorAll('main form input:not([type=hidden]), main form textarea, main form select').length,
    height: document.documentElement.scrollHeight,
    figTop: Math.round(document.querySelector('#fig_value_0').getBoundingClientRect().top + scrollY),
    toc: [...document.querySelectorAll('nav.toc a')].map((a) => a.textContent.trim()),
    tocSticky: document.querySelector('nav.toc') ? getComputedStyle(document.querySelector('nav.toc')).position : null,
    refs: [...document.querySelectorAll('.fig__refs')].map((n) => n.textContent.trim().replace(/\s+/g, ' ')),
    alsoShown: [...document.querySelectorAll('main p, main li')].map((n) => n.textContent.trim()).find((t) => /also shown on/i.test(t)) || null,
    removeButtons: [...document.querySelectorAll('button[name=fig_remove]')].map((b) => b.textContent.trim()),
    jsonPaths: /\w+\[\d+\]\.\w+/.test(document.querySelector('main').innerText),
  }));
  // TOC jump to Figures
  const figLink = page.locator('nav.toc a', { hasText: 'Figures' });
  if (await figLink.count()) { await figLink.click(); await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}/admin-11b-toc-figures.png` }); }
  // reference warning while typing a new value
  await page.fill('#fig_value_0', '99%'); await page.locator('#fig_label_0').focus(); await page.waitForTimeout(300);
  log.tasks.editFigure.refWarning = await page.evaluate(() => [...document.querySelectorAll('[id^="fig_warn_"]')].filter((n) => !n.hidden && n.textContent.trim()).map((n) => n.textContent.trim().replace(/\s+/g, ' ')));
  await page.screenshot({ path: `${OUT}/admin-11c-ref-warning.png` });
  // blank error path: should be refused, figure kept
  await act('blank value and label, save (error path)', async () => { await page.fill('#fig_value_0', ''); await page.fill('#fig_label_0', ''); await page.locator('button:has-text("Save draft"):visible').first().click(); });
  log.tasks.editFigure.blankResult = await state();
  log.tasks.editFigure.blankKeptSlot = await page.evaluate(() => ({ v1: document.querySelector('#fig_value_1')?.value, hasRow0: !!document.querySelector('#fig_value_0') }));
  await shot('12-case-blank-figure');
  await page.goto(caseUrl);
  await act('edit label (keep value), Save draft', async () => { await page.fill('#fig_label_0', beforeLabel + ' (re-audit)'); await page.locator('button:has-text("Save draft"):visible').first().click(); });
  log.tasks.editFigure.after = { value: await page.inputValue('#fig_value_0'), label: await page.inputValue('#fig_label_0') };
  await end();
  await page.screenshot({ path: `${OUT}/admin-13-case-saved-top.png` });
});

// ---- 3. preview + publish ----
await guard('publish', async () => {
  start('publish');
  await act('nav: Publish', async () => { await page.click('a[href="/admin/publish"]'); });
  await shot('20-publish-pending');
  log.tasks.publish.pending = (await page.evaluate(() => document.querySelector('main').innerText)).slice(0, 1500);
  const tp = Date.now();
  const prevBtn = page.locator('form[action="/admin/publish/preview"] button');
  await prevBtn.click();
  await page.waitForTimeout(700);
  log.tasks.publish.progressDuringPreview = await page.evaluate(() => { const p = document.querySelector('#build-progress'); return p ? { hidden: p.hidden, text: p.innerText.replace(/\s+/g, ' ').slice(0, 300), focused: document.activeElement === p } : null; });
  await page.screenshot({ path: `${OUT}/admin-21a-preview-progress.png` });
  await page.waitForLoadState('load'); await page.waitForURL(/\/admin\/publish/, { timeout: 300000 });
  await page.waitForFunction(() => !document.querySelector('[data-busy][disabled]'), null, { timeout: 300000 }).catch(() => {});
  actions++;
  log.tasks.publish.previewMs = Date.now() - tp;
  log.tasks.publish.afterPreview = await state();
  await shot('21-preview-built');
  log.tasks.publish.blocked = await page.locator('form[action="/admin/publish"] button[type=submit]').isDisabled();
  if (!log.tasks.publish.blocked) {
    await page.fill('#note', 'UX re-audit label edit');
    const tpub = Date.now();
    await page.locator('form[action="/admin/publish"] button[type=submit]').click();
    actions += 2;
    const samples = [];
    for (let i = 0; i < 6; i++) { await page.waitForTimeout(500); samples.push(await page.evaluate(() => { const p = document.querySelector('#build-progress'); return p && !p.hidden ? p.innerText.replace(/\s+/g, ' ').slice(0, 200) : null; }).catch(() => 'navigated')); if (i === 1) await page.screenshot({ path: `${OUT}/admin-22-publish-progress.png` }).catch(() => {}); }
    log.tasks.publish.progressSamples = samples;
    await page.waitForLoadState('load');
    await page.waitForFunction(() => /Published|went wrong|failed/i.test(document.querySelector('main')?.innerText || ''), null, { timeout: 300000 }).catch(() => {});
    log.tasks.publish.publishMs = Date.now() - tpub;
  }
  await end();
  await shot('23-published');
  // check the live (private) site carries the edit
  const live = await (await fetch(BASE + '/case-studies/cardiovascular-digital-first-transition/')).text();
  log.tasks.publish.liveHasEdit = live.includes('(re-audit)');
});

// ---- 4. second release, then roll back ----
await guard('rollback', async () => {
  await page.goto(caseUrl);
  await page.fill('#fig_label_0', beforeLabel); await page.locator('button:has-text("Save draft"):visible').first().click(); await page.waitForLoadState('load');
  await page.goto(BASE + '/admin/publish');
  if (!(await page.locator('form[action="/admin/publish"] button[type=submit]').isDisabled())) {
    await page.locator('form[action="/admin/publish"] button[type=submit]').click(); await page.waitForLoadState('load');
    await page.waitForFunction(() => /Published|went wrong|failed/i.test(document.querySelector('main')?.innerText || ''), null, { timeout: 300000 }).catch(() => {});
  }
  await shot('24-two-releases');
  start('rollback');
  const rb = page.locator('form[action="/admin/publish/rollback"] button').first();
  log.tasks.rollback.available = await rb.count();
  log.tasks.rollback.targetLabel = await rb.textContent().catch(() => null);
  if (await rb.count()) {
    await rb.click(); actions++;
    await page.waitForTimeout(200);
    log.tasks.rollback.armedLabel = await rb.textContent().catch(() => null);
    await page.screenshot({ path: `${OUT}/admin-30-rollback-armed.png` });
    await act('click again to confirm', async () => { await rb.click(); });
    await page.waitForFunction(() => /Rolled back|went wrong|failed/i.test(document.querySelector('main')?.innerText || ''), null, { timeout: 300000 }).catch(() => {});
  }
  await end();
  await shot('31-rolled-back');
  const live = await (await fetch(BASE + '/case-studies/cardiovascular-digital-first-transition/')).text();
  log.tasks.rollback.liveHasEditAgain = live.includes('(re-audit)');
  log.tasks.rollback.draftState = (await page.evaluate(() => document.querySelector('main').innerText)).match(/No draft changes[^\n]*/)?.[0] || null;
});

// ---- 5. triage a lead ----
await guard('lead', async () => {
  start('lead');
  await act('nav: Leads', async () => { await page.click('a[href="/admin/leads"]'); });
  await shot('40-leads');
  log.tasks.lead.list = await page.evaluate(() => ({ rows: document.querySelectorAll('main table tbody tr').length, cols: [...document.querySelectorAll('main table th[scope=col]')].map((t) => t.textContent.trim()), firstRow: document.querySelector('main table tbody tr')?.innerText.replace(/\s+/g, ' ') }));
  const leadLink = page.locator('main table a[href^="/admin/leads/"]').first();
  if (await leadLink.count()) {
    await act('open lead', async () => { await leadLink.click(); });
    await shot('41-lead-detail');
    await page.screenshot({ path: `${OUT}/admin-41b-lead-detail-fold.png` });
    log.tasks.lead.detail = await page.evaluate(() => ({ h1: document.querySelector('h1')?.innerText.replace(/\s+/g, ' '), h2: [...document.querySelectorAll('main h2')].map((h) => h.textContent.trim()), statusSection: document.querySelector('#ld-status')?.parentElement.innerText.replace(/\s+/g, ' ').slice(0, 300), height: document.documentElement.scrollHeight, rawKeys: [...document.querySelectorAll('dt')].map((d) => d.textContent.trim()).filter((t) => /^[a-z]+[A-Z_]?[a-z]*$/.test(t) && t.length < 10) }));
    await act('Mark as contacted', async () => { await page.locator('form[action$="/status"] button[value="contacted"]').click(); });
    log.tasks.lead.afterStatus = await state();
    log.tasks.lead.statusNow = await page.evaluate(() => document.querySelector('#ld-status')?.parentElement.innerText.replace(/\s+/g, ' ').slice(0, 200));
    await act('add note + Save notes', async () => { await page.fill('#f_notes', 'Re-audit test note (throwaway server).'); await page.locator('form[action$="/notes"] button').click(); });
    log.tasks.lead.afterNotes = await state();
  }
  await end();
  await shot('42-lead-triaged');
});

// ---- 6. partner: create, edit, create resource, assign from partner page, portal download, deactivate ----
let partnerPw = null;
await guard('partnerCreate', async () => {
  start('partnerCreate');
  await act('nav: Partners', async () => { await page.click('a[href="/admin/partners"]'); });
  await act('New partner', async () => { await page.click('a[href="/admin/partners/new"]'); });
  await act('submit empty (error path)', async () => { await page.locator('main form button[type=submit]').first().click(); });
  log.tasks.partnerCreate.emptyErrors = await state();
  await shot('51-partner-errors');
  await act('fill + create', async () => { await page.fill('#f_name', 'Reaudit Partner'); await page.fill('#f_organisation', 'Reaudit Org'); await page.fill('#f_username', 'reaudit.partner'); await page.locator('main form button[type=submit]').first().click(); });
  const txt = await page.evaluate(() => [...document.querySelectorAll('.secret, .mono')].map((n) => n.textContent.trim()).join(' '));
  partnerPw = (txt.match(/\b[A-Za-z0-9]{16,32}\b/) || [])[0] || null;
  log.tasks.partnerCreate.passwordShown = !!partnerPw;
  await end();
  await shot('52-partner-created');
});
await guard('partnerEdit', async () => {
  start('partnerEdit');
  await act('nav: Partners', async () => { await page.goto(BASE + '/admin/partners'); });
  await act('open partner', async () => { await page.click('main a:has-text("Reaudit Partner")'); });
  log.tasks.partnerEdit.editUrl = page.url().replace(BASE, '');
  await act('set expiry, Save', async () => { await page.fill('#f_expires', '2027-12-31'); await page.locator('main form button[type=submit]:has-text("Save")').first().click(); });
  log.tasks.partnerEdit.httpOk = !/Server error/i.test(await page.content());
  await end();
  await shot('53-partner-edited');
});
await guard('resourceAssign', async () => {
  start('resourceAssign');
  // "Add a resource for <name>" from the partner page (pre-ticks the partner)
  const addFor = page.locator('a[href*="/admin/partner-resources/new?partner="]');
  log.tasks.resourceAssign.addForLink = await addFor.count();
  if (await addFor.count()) await act('Add a resource for Reaudit Partner', async () => { await addFor.first().click(); });
  else await act('New resource', async () => { await page.goto(BASE + '/admin/partner-resources/new'); });
  log.tasks.resourceAssign.preTicked = await page.evaluate(() => [...document.querySelectorAll('input[name=partners]:checked')].map((i) => i.parentElement.textContent.trim()));
  await shot('54-resource-new');
  const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
  await act('fill, attach pdf, add (no tick)', async () => {
    await page.fill('#f_title', 'Re-audit capabilities deck');
    await page.selectOption('#f_type', { index: 0 });
    await page.check('input[name=kind][value=file]').catch(() => {});
    await page.setInputFiles('#f_file', { name: 'reaudit.pdf', mimeType: 'application/pdf', buffer: pdf });
    // untick so the assignment is done afterwards from the partner page (the path that returned 500)
    for (const c of await page.locator('input[name=partners]:checked').all()) await c.uncheck();
    await page.locator('main form button[type=submit]').first().click();
  });
  log.tasks.resourceAssign.afterResource = await state();
  await shot('55-resource-created');
  // edit the resource (was HTTP 500)
  await act('edit resource title, Save', async () => { await page.fill('#f_title', 'Re-audit capabilities deck v2'); await page.locator('main form button[type=submit]').first().click(); });
  log.tasks.resourceAssign.resourceEditOk = !/Server error/i.test(await page.content());
  log.tasks.resourceAssign.afterResourceEdit = await state();
  // assign from the partner page
  await act('nav: partner page', async () => { await page.goto(BASE + log.tasks.partnerEdit.editUrl); });
  await act('tick resource, Save partner', async () => { await page.locator('input[name=resources]').first().check(); await page.locator('main form button[type=submit]:has-text("Save")').first().click(); });
  log.tasks.resourceAssign.assignOk = !/Server error/i.test(await page.content());
  await end();
  await shot('56-partner-assigned');
});
await guard('partnerPortal', async () => {
  const pctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const pp = await pctx.newPage();
  log.partnerPortal = {};
  await pp.goto(BASE + '/partner-access/');
  await pp.locator('[data-consent-choice="denied"]').click().catch(() => {});
  await pp.fill('input[name=username]', 'reaudit.partner'); await pp.fill('input[name=password]', 'wrong-password-1');
  await pp.locator('main form button[type=submit]').first().click(); await pp.waitForLoadState('load');
  log.partnerPortal.wrongPw = { url: pp.url().replace(BASE, ''), text: (await pp.evaluate(() => document.querySelector('main')?.innerText || document.body.innerText)).slice(0, 300) };
  await pp.screenshot({ path: `${OUT}/partner-01-wrong-password.png`, fullPage: true });
  if (partnerPw) {
    const t = Date.now();
    await pp.fill('input[name=username]', 'reaudit.partner'); await pp.fill('input[name=password]', partnerPw);
    await pp.locator('form button[type=submit]').first().click(); await pp.waitForLoadState('load');
    log.partnerPortal.afterSignin = { url: pp.url().replace(BASE, ''), h1: await pp.locator('h1').first().textContent().catch(() => null) };
    await pp.screenshot({ path: `${OUT}/partner-02-forced-password.png`, fullPage: true });
    if (await pp.locator('#p-current').count()) {
      await pp.fill('#p-current', partnerPw); await pp.fill('#p-password', 'Partner-throwaway-2026!x'); await pp.fill('#p-confirm', 'Partner-throwaway-2026!x');
      await pp.locator('main form button[type=submit], form button[type=submit]').first().click(); await pp.waitForLoadState('load');
    }
    log.partnerPortal.home = { url: pp.url().replace(BASE, ''), text: (await pp.evaluate(() => document.body.innerText)).slice(0, 1000) };
    await pp.screenshot({ path: `${OUT}/partner-03-home.png`, fullPage: true });
    const dl = pp.locator('a[href^="/partner/r/"]').first();
    if (await dl.count()) { const [d] = await Promise.all([pp.waitForEvent('download', { timeout: 10000 }).catch(() => null), dl.click()]); log.partnerPortal.download = d ? d.suggestedFilename() : 'no download event: ' + pp.url(); }
    log.partnerPortal.ms = Date.now() - t;
    await pp.setViewportSize({ width: 390, height: 844 }); await pp.goto(BASE + '/partner/');
    log.partnerPortal.m390hScroll = await pp.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    await pp.screenshot({ path: `${OUT}/partner-04-home-m390.png`, fullPage: true });
  }
  await pctx.close();
  // off-boarding: deactivate the partner, then the partner cannot sign in
  start('partnerDeactivate');
  await act('open partner', async () => { await page.goto(BASE + log.tasks.partnerEdit.editUrl); });
  await act('untick Active, Save', async () => { await page.locator('input[name=active]').uncheck(); await page.locator('main form button[type=submit]:has-text("Save")').first().click(); });
  log.tasks.partnerDeactivate.ok = !/Server error/i.test(await page.content());
  await end();
  await shot('57-partner-deactivated');
  const qctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const q = await qctx.newPage();
  await q.goto(BASE + '/partner-access/'); await q.fill('input[name=username]', 'reaudit.partner'); await q.fill('input[name=password]', 'Partner-throwaway-2026!x');
  await q.locator('main form button[type=submit]').first().click(); await q.waitForLoadState('load');
  log.partnerPortal.afterDeactivate = (await q.evaluate(() => document.body.innerText)).slice(0, 300);
  await q.screenshot({ path: `${OUT}/partner-05-deactivated-signin.png` });
  await qctx.close();
});

// ---- 7. narrow screens, audit log, expired-session POST ----
await guard('mobile', async () => {
  log.mobile = {};
  for (const [n, path] of [['60-dashboard', '/admin'], ['61-cases', '/admin/cases'], ['62-leads', '/admin/leads'], ['63-publish', '/admin/publish'], ['64-case-edit', caseUrl?.replace(BASE, '') || '/admin/cases']]) {
    await page.setViewportSize({ width: 390, height: 844 }); await page.goto(BASE + path);
    log.mobile[path] = await page.evaluate(() => ({ hScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth, menuBtn: !!document.querySelector('.menu-btn') && getComputedStyle(document.querySelector('.menu-btn')).display !== 'none', mainTop: Math.round(document.querySelector('main').getBoundingClientRect().top) }));
    await shot(`${n}-m390`, false);
  }
  const mb = page.locator('.menu-btn');
  if (await mb.count()) { await mb.click(); await page.waitForTimeout(300); await shot('65-menu-open-m390', false); }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE + '/admin/audit'); await shot('70-audit-log', false);
  log.audit = await page.evaluate(() => [...document.querySelectorAll('main table tbody tr')].slice(0, 14).map((r) => r.innerText.replace(/\s+/g, ' ').slice(0, 220)));
});
const r = await fetch(BASE + '/admin/leads/0000000000000000/notes', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: BASE, accept: 'text/html' }, body: 'notes=x', redirect: 'manual' });
log.expiredPost = { status: r.status, type: r.headers.get('content-type'), body: (await r.text()).replace(/\s+/g, ' ').slice(0, 300) };
save();
console.log(JSON.stringify(log.errors), 'done');
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
