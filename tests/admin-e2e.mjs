// End-to-end test for the admin backend (waves 1 and 2):
// sign-in -> forced password change -> edit a case figure -> preview -> publish
// -> change visible on the public page -> rollback; public lead -> admin inbox -> status -> CSV;
// partner + uploaded file -> partner sign-in -> only their resources -> download logged;
// offering FAQ text edit -> preview -> publish -> public page; sign-out.
//
//   node tests/admin-e2e.mjs
//   Env: E2E_PORT (4192), CHROME (path to Chrome), E2E_KEEP=1 keeps the temp data dir.
//
// Uses a throwaway DATA_DIR and its own isolated site build (.out-admin-e2e/),
// so the real local-data/ and dist/ are never touched.
import { chromium } from 'playwright-core';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { totp, base32Decode } from '../server/mfa.mjs';
import { run as cli } from '../server/admin-cli.mjs';
import { startServer, solvePow } from './helpers/serve.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT_NAME = (process.env.E2E_OUT || 'admin-e2e').replace(/[^a-z0-9-]/gi, '');   // E2E_OUT=name: a separate build folder (parallel runs)
const SITE = `.out-${OUT_NAME}`;
const DATA = mkdtempSync(join(tmpdir(), 'ommo-admin-e2e-'));
const SLUG = 'pain-relief-portfolio-market-share';
const MARK = `E2E label ${Date.now().toString(36)}`;
const NEW_PASSWORD = 'correct horse battery staple 42';

let failures = 0; let passes = 0;
// A solid-colour PNG of the given size (for the upload test).
function makePng(w, h) {
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'latin1'), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td) >>> 0); return Buffer.concat([len, td, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 0x47)]);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(Buffer.concat(Array.from({ length: h }, () => row)))), chunk('IEND', Buffer.alloc(0))]);
}
const check = (ok, name, detail = '') => { if (ok) { passes++; console.log(`  ok   ${name}`); } else { failures++; console.log(`  FAIL ${name}${detail ? ` -- ${detail}` : ''}`); } };

// 1. A fresh isolated site build (the "live" site for this test).
console.log('Building the isolated test site...');
const b = spawnSync(process.execPath, ['src/build.mjs'], { cwd: ROOT, env: { ...process.env, OMMO_OUT: OUT_NAME, OMMO_OUT_DIR: '', CONTENT_DIR: '', CONTENT_SOURCE: 'files', DATA_DIR: DATA }, encoding: 'utf8' });
if (b.status !== 0) { console.error(b.stdout, b.stderr); process.exit(1); }

// 2. Bootstrap the admin account; capture the one-time password from the CLI output.
let otp = '';
await cli(['create-admin', '--email', 'e2e-admin@ommo.local', '--name', 'E2E Admin'], { dataDir: DATA, out: { log: (s) => { const m = /One-time password[^:]*: (\S+)/.exec(s); if (m) otp = m[1]; }, error: console.error } });
check(otp.length === 20, 'create-admin prints a 20-character one-time password');

// 3. Server on its own port with the throwaway data dir.
// E2E_PORT is a preference: on a clash the helper moves to a free port; it waits for /healthz (no fixed sleeps).
const srv = await startServer({ port: Number(process.env.E2E_PORT) || 0, env: { SITE_DIR: SITE, DATA_DIR: DATA } });
const server = srv.child;
const BASE = srv.base;

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const context = await browser.newContext();
const page = await context.newPage();
const cspErrors = [];
page.on('console', (m) => { if (m.type() === 'error' && /Content Security Policy|Refused to/i.test(m.text())) cspErrors.push(m.text()); });
const publicText = async (path) => { const r = await fetch(BASE + path); return { status: r.status, text: await r.text() }; };

try {
  // Public site untouched; admin hidden from anonymous users.
  check((await publicText('/')).status === 200, 'public home page still served');
  check((await fetch(`${BASE}/api/leads`)).status === 405, '/api/leads still answers (405 on GET)');
  let r = await fetch(`${BASE}/admin/cases`, { redirect: 'manual' });
  check(r.status === 303 && r.headers.get('location') === '/admin/login', 'anonymous /admin/cases redirects to sign-in');
  check(r.headers.get('cache-control') === 'no-store' && /noindex/.test(r.headers.get('x-robots-tag') || ''), 'admin responses are no-store and noindex');
  r = await fetch(`${BASE}/admin/preview/`, { redirect: 'manual' });
  check(r.status === 404, 'anonymous preview is 404');
  r = await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: 'https://evil.example' }, body: 'email=x&password=y' });
  check(r.status === 403, 'cross-site POST to sign-in refused');

  // Sign in: wrong password first (generic error), then the one-time password.
  await page.goto(`${BASE}/admin`);
  check(new URL(page.url()).pathname === '/admin/login', 'GET /admin lands on sign-in');
  await page.fill('#email', 'e2e-admin@ommo.local'); await page.fill('#password', 'wrong password here');
  await page.click('button[type=submit]');
  check(await page.locator('.error-summary').isVisible() && /Sign-in failed/.test(await page.textContent('.error-summary')), 'wrong password shows the generic error');
  await page.fill('#email', 'e2e-admin@ommo.local'); await page.fill('#password', otp);
  await page.click('button[type=submit]');
  check(new URL(page.url()).pathname === '/admin/account', 'first sign-in forces a password change');
  const cookies = await context.cookies();
  const sc = cookies.find((c) => c.name === 'ommo_admin');
  check(sc && sc.httpOnly && sc.sameSite === 'Strict' && sc.path === '/admin', 'session cookie is HttpOnly, SameSite=Strict, Path=/admin');
  await page.goto(`${BASE}/admin/cases`);
  check(new URL(page.url()).pathname === '/admin/account', 'other admin pages are blocked until the password is changed');

  // Forced change: a short password is refused with an error summary.
  await page.fill('#f_current', otp); await page.fill('#f_password', 'short'); await page.fill('#f_confirm', 'short');
  await page.click('form.form button[type=submit]');
  check(await page.locator('.error-summary').isVisible(), 'short password refused with an error summary');
  check(await page.evaluate(() => document.activeElement?.classList.contains('error-summary')), 'error summary receives focus');
  await page.fill('#f_current', otp); await page.fill('#f_password', NEW_PASSWORD); await page.fill('#f_confirm', NEW_PASSWORD);
  await page.click('form.form button[type=submit]');
  check(new URL(page.url()).pathname === '/admin', 'password changed, dashboard shown');
  const sc2 = (await context.cookies()).find((c) => c.name === 'ommo_admin');
  check(sc2 && sc2.value !== sc.value, 'session id rotated after the password change');

  // Two-step verification (Sprint 2): set up with the key shown once, confirm with a code, recovery codes shown once.
  await page.goto(`${BASE}/admin/account`);
  await page.click('a[href="/admin/account/mfa"]');
  await page.click('form[action="/admin/account/mfa"] button[type=submit]');
  const mfaKey = (await page.textContent('p.mono.secret')).replace(/\s+/g, '');
  check(/^[A-Z2-7]{32}$/.test(mfaKey) && /otpauth:\/\/totp\//.test(await page.textContent('main')), 'two-step setup shows the key and otpauth link');
  const qr = await page.locator('svg#mfa-qr');
  check(await qr.isVisible() && /QR code/.test(await page.textContent('#mfa-qr-title')) && (await qr.boundingBox()).width >= 150, 'two-step setup shows a named QR code next to the manual key');
  check(await page.isHidden('.menu-btn'), 'desktop: the Menu button is hidden (the side navigation is shown)');
  await page.fill('#f_code', '000000'); await page.click('form[action="/admin/account/mfa"] button[type=submit]');
  check(/not correct/.test(await page.textContent('main')), 'a wrong setup code is refused');
  await page.fill('#f_code', totp(base32Decode(mfaKey))); await page.click('form[action="/admin/account/mfa"] button[type=submit]');
  const recovery = await page.$$eval('ul.secret-list li', (li) => li.map((x) => x.textContent.trim()));
  check(/Two-step verification is on/.test(await page.textContent('main')) && recovery.length === 10, 'two-step verification turned on, 10 recovery codes shown once');
  await page.goto(`${BASE}/admin/account/mfa`);
  check(!(await page.content()).includes(mfaKey.slice(0, 12)) && /10 recovery codes left/.test(await page.textContent('main')), 'the key is not shown again');

  // Case list, filter, edit.
  await page.goto(`${BASE}/admin/cases?q=pain-relief`);
  check(await page.locator(`a[href="/admin/cases/${SLUG}"]`).count() === 1, 'case search finds the case');
  await page.goto(`${BASE}/admin/cases/${SLUG}`);
  const oldLabel = await page.inputValue('#fig_label_0');
  // Validation: a 60-character short title is refused and nothing is saved.
  const oldTitle = await page.inputValue('#f_cardTitle');
  await page.fill('#f_cardTitle', 'x'.repeat(60));
  await page.click('.sticky-save button');
  check(await page.locator('.error-summary a[href="#f_cardTitle"]').count() === 1, 'short title over 48 characters is refused');
  await page.fill('#f_cardTitle', oldTitle);
  await page.fill('#fig_label_0', MARK);
  await page.click('.sticky-save button');
  check(/Draft saved/.test(await page.textContent('main')), 'figure edit saved as a draft');
  check(!(await publicText(`/case-studies/${SLUG}/`)).text.includes(MARK), 'draft is not live yet');

  // Case lifecycle: create (validation first), then a featured case cannot be hidden.
  await page.goto(`${BASE}/admin/cases/new`);
  await page.fill('#f_slug', 'E2E Bad Slug');
  await page.click('.sticky-save button');
  const summaryText = await page.textContent('.error-summary');
  check(/Slug must use/.test(summaryText) && /Short title is required/.test(summaryText), 'new case: validation errors listed in the summary');
  await page.fill('#f_slug', 'e2e-new-case');
  await page.fill('#f_cardTitle', 'E2E new case');
  await page.fill('#f_title', 'E2E new case headline');
  await page.fill('#f_summary', 'A test case created by the end-to-end test.');
  await page.fill('#f_seoDescription', 'A test case created by the end-to-end test.');
  await page.fill('#f_client', 'Global biopharma company');
  await page.selectOption('#f_industry', 'pharma');
  await page.fill('#f_therapyArea', 'Oncology');
  await page.selectOption('#f_stage', 'Launch');
  await page.check('input[name="f_services"][value="campaign-operations"]');
  await page.fill('#f_context', 'Context.'); await page.fill('#f_challenge', 'A challenge.'); await page.fill('#f_approach', 'A step.'); await page.fill('#f_results', 'A result.');
  await page.fill('#fig_value_0', '10%'); await page.fill('#fig_label_0', 'more of something');
  await page.fill('#f_period', '12 months'); await page.fill('#f_method', 'As reported');
  await page.fill('#f_parentUrl', 'https://www.indegene.com/insights/case-studies/example');
  await page.click('.sticky-save button');
  check(new URL(page.url()).pathname === '/admin/cases/e2e-new-case' && /created/.test(await page.textContent('main')), 'new case created as a draft');
  check(/unpublished/.test(await page.textContent('.head')), 'new case starts unpublished');
  await page.goto(`${BASE}/admin/cases?status=unpublished`);
  check(await page.locator('a[href="/admin/cases/e2e-new-case"]').count() === 1, 'status filter lists the new case');
  await page.goto(`${BASE}/admin/cases/mid-year-vendor-transition`);
  await page.click('button[name="status"][value="archived"]');
  check(/Choose another case there first/.test(await page.textContent('.error-summary')), 'a featured case cannot be archived while referenced');

  // Preview build.
  await page.goto(`${BASE}/admin/publish`);
  check(/Case studies/.test(await page.textContent('.changes')) && !/case-studies/.test(await page.textContent('.changes')), 'publish page lists the draft change (plain names)');
  await page.click('form[action="/admin/publish/preview"] button', { noWaitAfter: true });
  await page.waitForURL(/flash=preview/, { timeout: 120000 });
  await page.goto(`${BASE}/admin/preview/case-studies/${SLUG}/`);
  check((await page.content()).includes(MARK), 'preview shows the draft figure');
  check(await page.locator('.ommo-admin-preview').count() === 1, 'preview carries the admin preview banner');
  r = await fetch(`${BASE}/admin/preview/case-studies/${SLUG}/`, { redirect: 'manual' });
  check(r.status === 404, 'preview not reachable without a session');

  // Publish.
  await page.goto(`${BASE}/admin/publish`);
  await page.fill('#note', 'e2e publish');
  await page.click('form[action="/admin/publish"] button[type=submit]', { noWaitAfter: true });
  await page.waitForURL(/flash=published/, { timeout: 120000 });
  const live = await publicText(`/case-studies/${SLUG}/`);
  check(live.status === 200 && live.text.includes(MARK), 'published change is on the public page');
  check(/No draft changes/.test(await page.textContent('main')), 'no draft changes after publishing');

  // Rollback to the baseline (the site before the first admin publish).
  const baselineBtn = page.locator('tr', { hasText: 'Site before the first publish' }).locator('button');
  check(await baselineBtn.count() === 1, 'baseline release offered for rollback');
  await baselineBtn.click(); await baselineBtn.click({ noWaitAfter: true });   // second click confirms
  await page.waitForURL(/flash=rolledback/, { timeout: 120000 });
  const after = await publicText(`/case-studies/${SLUG}/`);
  check(after.status === 200 && !after.text.includes(MARK), 'rollback restored the previous public page');
  await page.goto(`${BASE}/admin/cases/${SLUG}`);
  check(await page.inputValue('#fig_label_0') === oldLabel, 'rollback restored the case content in the admin');
  await page.goto(`${BASE}/admin/cases/e2e-new-case`);
  check(/unpublished/.test(await page.textContent('.head')), 'a case created after the restored release is kept (hidden)');

  // ---------------------------------------------------------------- wave 2: leads
  const consentV = JSON.parse(readFileSync(join(ROOT, 'content', 'site.json'), 'utf8')).consentText.version;
  // The public form's bot check: fetch a challenge and solve it (the browser does this in forms.js).
  const ch = await (await fetch(`${BASE}/api/pow`)).json();
  const lz = (b) => { let n = 0; for (const x of b) { if (x === 0) { n += 8; continue; } return n + Math.clz32(x) - 24; } return n; };
  const nonce = (await solvePow(ch.challenge, ch.difficulty)).split(':').pop();   // non-blocking (helpers/serve.mjs)
  r = await fetch(`${BASE}/api/leads`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ formType: 'expert', fullName: 'E2E Buyer', email: 'e2e.buyer@examplepharma.com', company: 'E2E Pharma', role: 'director', topic: 'campaign-operations', message: 'Need help with releases', privacy: true, privacyVersion: consentV, fillMs: 9000, pow: `${ch.challenge}:${nonce}` }) });
  const leadRef = (await r.json()).reference;
  check(r.status === 200 && /^IND-\d{6}-[0-9A-F]{6}$/.test(leadRef || ''), 'public lead accepted with a reference', leadRef);
  await page.goto(`${BASE}/admin/leads`);
  check(await page.locator(`a:has-text("${leadRef}")`).count() === 1, 'lead appears in /admin/leads');
  check(await page.locator('tr', { hasText: leadRef }).locator('.pill--warn').count() === 0, 'a lead with a valid proof of work is not flagged for review');
  await page.selectOption('#lf-group', 'operations'); await page.click('form.filters button[type=submit]');
  check(await page.locator(`a:has-text("${leadRef}")`).count() === 1 && /group=operations/.test(page.url()), 'offer group filter keeps the lead');
  await page.click(`a:has-text("${leadRef}")`);
  const leadText = await page.textContent('main');
  check(leadText.includes('E2E Pharma') && leadText.includes('Need help with releases') && /(Accepted|Acknowledged) · version/.test(leadText), 'lead detail shows the fields and the consent record');
  await page.click('button[name="status"][value="contacted"]');
  check(/Status changed/.test(await page.textContent('main')) && /Contacted/.test(await page.textContent('.head')), 'lead status changed to contacted');
  await page.fill('#f_notes', 'Called back by E2E'); await page.click('form[action$="/notes"] button[type=submit]');
  check(/Notes saved/.test(await page.textContent('main')), 'internal note saved');
  const csv = await page.request.get(`${BASE}/admin/leads.csv?status=contacted`);
  const csvText = await csv.text();
  check(csv.status() === 200 && /text\/csv/.test(csv.headers()['content-type']) && csvText.includes(leadRef) && csvText.includes('contacted') && csvText.includes('Called back by E2E'), 'CSV export (filtered) contains the lead');
  await page.goto(`${BASE}/admin/settings`);
  check(/Not sent: (email not configured|no alert address)/.test(await page.textContent('main')), 'alert recorded in the outbox as not sent (no SMTP)');
  check(/Partner access log: delete after/.test(await page.textContent('main')) && /Analytics events: delete after/.test(await page.textContent('main')), 'settings show a retention period per store');

  // ---------------------------------------------------------------- Sprint 3 privacy: notice, sensitive lead, data request
  {
    const contact = await publicText('/contact/');
    check(/class="form__notice"/.test(contact.text) && /Kept for \d+ days, then deleted/.test(contact.text) && /href="\/cookies\/"/.test(contact.text), 'public form shows the layered notice (retention, cookies link)');
    const ch2 = await (await fetch(`${BASE}/api/pow`)).json();
    const n2 = (await solvePow(ch2.challenge, ch2.difficulty)).split(':').pop();   // non-blocking (helpers/serve.mjs)
    const pvMsg = 'Patient Jane Roe had a severe rash after the second dose';
    r = await fetch(`${BASE}/api/leads`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ formType: 'expert', fullName: 'E2E Subject', email: 'e2e.subject@examplepharma.com', company: 'Subject Pharma', role: 'manager', topic: 'campaign-operations', message: pvMsg, privacy: true, privacyVersion: consentV, marketing: true, marketingVersion: consentV, fillMs: 9000, pow: `${ch2.challenge}:${n2}` }) });
    const pv = await r.json();
    check(r.status === 200 && pv.review === 'sensitive' && /side effect/.test(pv.notice || ''), 'a possible adverse event is accepted with the pharmacovigilance notice');
    await page.goto(`${BASE}/admin/leads?queue=pv`);
    check(await page.locator(`a:has-text("${pv.reference}")`).count() === 1 && !(await page.textContent('main')).includes('Jane Roe'), 'review queue lists the lead with the message hidden');
    await page.click(`a:has-text("${pv.reference}")`);
    check(/Possible adverse event or health data/.test(await page.textContent('main')) && !(await page.textContent('main')).includes('Jane Roe'), 'detail shows a warning banner and hides the message');
    await page.click('button:has-text("Show the message")');
    check((await page.textContent('main')).includes(pvMsg), 'reveal shows the message');
    const pvCsv = await (await page.request.get(`${BASE}/admin/leads.csv`)).text();
    check(pvCsv.includes(pv.reference) && !pvCsv.includes('Jane Roe'), 'CSV masks the sensitive message');
    // Data request: log, find, export JSON, erase with confirmation.
    await page.goto(`${BASE}/admin/leads`);
    await page.click('a:has-text("Data requests")');
    await page.fill('#f_email', 'e2e.subject@examplepharma.com'); await page.selectOption('#f_type', 'erasure'); await page.fill('#f_notes', 'Received through the contact form');
    await page.click('button:has-text("Log request and find data")');
    const reqText = await page.textContent('main');
    check(/Request logged/.test(reqText) && /Due in 30 days/.test(reqText) && /Consent ledger\s*2/.test(reqText), 'request logged with a 30-day due date; lead and consent ledger found');
    const exp = await page.request.get(`${page.url().split('?')[0]}/export.json`);
    const expJson = JSON.parse(await exp.text());
    check(exp.status() === 200 && /attachment/.test(exp.headers()['content-disposition']) && expJson.leads[0]?.reference === pv.reference && expJson.consentLedger.length === 2, 'export JSON downloads everything about the person');
    await page.click('button:has-text("Erase all")');
    check(/Yes, erase permanently/.test(await page.textContent('main')), 'erase asks for confirmation');
    await page.click('button:has-text("Yes, erase permanently")');
    check(/Everything about this address was erased/.test(await page.textContent('main')) && /Cleared when the request was closed/.test(await page.textContent('main')), 'erased; request closed and address cleared');
    r = await fetch(`${BASE}/admin/leads?q=${encodeURIComponent(pv.reference)}`, { headers: { cookie: (await context.cookies()).filter((c) => c.name === 'ommo_admin').map((c) => `${c.name}=${c.value}`).join('; ') } });
    check(/0 leads match these filters/.test(await r.text()), 'erased lead is gone from the inbox');
    await page.goto(`${BASE}/admin/leads/requests`);
    check(/Completed/.test(await page.textContent('main')) && /E2E Admin/.test(await page.textContent('main')), 'register shows the completed request and who handled it');
  }

  // Least privilege (Sprint 2): an Editor works lead by lead but cannot export them all.
  let edOtp = '';
  await cli(['create-admin', '--email', 'e2e-editor@ommo.local', '--name', 'E2E Editor', '--role', 'editor'], { dataDir: DATA, out: { log: (s) => { const m = /One-time password[^:]*: (\S+)/.exec(s); if (m) edOtp = m[1]; }, error: console.error } });
  {
    const ectx = await browser.newContext(); const epage = await ectx.newPage();
    await epage.goto(`${BASE}/admin/login`);
    await epage.fill('#email', 'e2e-editor@ommo.local'); await epage.fill('#password', edOtp); await epage.click('button[type=submit]');
    await epage.fill('#f_current', edOtp); await epage.fill('#f_password', 'Password123!'); await epage.fill('#f_confirm', 'Password123!');
    await epage.click('form.form button[type=submit]');
    check(/common or breached/.test(await epage.textContent('main')), 'a common password is refused at the forced change');
    await epage.fill('#f_current', edOtp); await epage.fill('#f_password', 'amber kettle orbit 61'); await epage.fill('#f_confirm', 'amber kettle orbit 61');
    await epage.click('form.form button[type=submit]');
    await epage.goto(`${BASE}/admin/leads`);
    check(new URL(epage.url()).pathname === '/admin/leads' && await epage.locator('a[href^="/admin/leads.csv"]').count() === 0, 'editors see the lead inbox without the export button');
    check((await epage.request.get(`${BASE}/admin/leads.csv`)).status() === 403, 'editors cannot export leads (403)');
    await epage.goto(`${BASE}/admin/audit`);
    check(/Admins only/.test(await epage.textContent('main')), 'audit details are hidden from editors');
    await ectx.close();
  }

  // ---------------------------------------------------------------- wave 2: partner portal
  const makePartner = async (name, username) => {
    await page.goto(`${BASE}/admin/partners/new`);
    await page.fill('#f_name', name); await page.fill('#f_organisation', `${name} Org`); await page.fill('#f_username', username);
    await page.click('form.form button[type=submit]');
    return (await page.textContent('.secret')).trim();
  };
  const pwA = await makePartner('Partner Alpha', 'e2e-alpha');
  const pwB = await makePartner('Partner Bravo', 'e2e-bravo');
  check(pwA.length === 20 && pwB.length === 20 && pwA !== pwB, 'partner passwords generated and shown once');
  const pdfPath = join(DATA, 'alpha-deck.pdf'); writeFileSync(pdfPath, '%PDF-1.4\n% E2E alpha deck\n');
  const pdfB = join(DATA, 'bravo-deck.pdf'); writeFileSync(pdfB, '%PDF-1.4\n% E2E bravo deck\n');
  const addResource = async (title, file, partnerName) => {
    await page.goto(`${BASE}/admin/partner-resources/new`);
    await page.fill('#f_title', title); await page.selectOption('#f_type', 'deck'); await page.check('input[name="kind"][value="file"]');
    await page.setInputFiles('#f_file', file);
    await page.locator('label.check', { hasText: partnerName }).locator('input').check();
    await page.click('form.form button[type=submit]');
    return Number(/partner-resources\/(\d+)/.exec(page.url())?.[1]);
  };
  const resA = await addResource('Alpha deck', pdfPath, 'Partner Alpha');
  const resB = await addResource('Bravo deck', pdfB, 'Partner Bravo');
  check(resA > 0 && resB > 0 && /Resource added/.test(await page.textContent('main')), 'files uploaded and assigned');
  const pctx = await browser.newContext({ acceptDownloads: true });
  const ppage = await pctx.newPage();
  ppage.on('console', (m) => { if (m.type() === 'error' && /Content Security Policy|Refused to/i.test(m.text())) cspErrors.push(m.text()); });
  await ppage.goto(`${BASE}/partner-access/`);
  await ppage.fill('#pa-username', 'e2e-alpha'); await ppage.fill('#pa-password', 'not the password');
  await ppage.click('form[data-partner-signin] button[type=submit]');
  await ppage.waitForURL('**/partner/login');   // the form posts after its proof of work (forms.js)
  check(/Sign-in failed/.test(await ppage.textContent('main')), 'wrong partner password shows the generic error');
  await ppage.fill('#p-username', 'e2e-alpha'); await ppage.fill('#p-password', pwA);
  await ppage.click('form button[type=submit]');
  check(new URL(ppage.url()).pathname === '/partner/password', 'first partner sign-in asks for a new password');
  await ppage.goto(`${BASE}/partner/`);
  check(new URL(ppage.url()).pathname === '/partner/password', 'resources wait until the partner chooses a password');
  await ppage.fill('#p-current', pwA); await ppage.fill('#p-password', 'e2e-alpha2026'); await ppage.fill('#p-confirm', 'e2e-alpha2026');
  await ppage.click('form button[type=submit]');
  check(/common or breached/.test(await ppage.textContent('main')), 'a password built from the username is refused');
  await ppage.fill('#p-current', pwA); await ppage.fill('#p-password', 'velvet canyon radio 47'); await ppage.fill('#p-confirm', 'velvet canyon radio 47');
  await ppage.click('form button[type=submit]');
  check(new URL(ppage.url()).pathname === '/partner/', 'partner signs in from the public page and sets a password');
  const pc = (await pctx.cookies()).find((c) => c.name === 'ommo_partner');
  check(pc && pc.httpOnly && pc.sameSite === 'Lax' && pc.path === '/partner', 'partner cookie is HttpOnly, SameSite=Lax, Path=/partner');
  const plist = await ppage.textContent('main');
  check(plist.includes('Alpha deck') && !plist.includes('Bravo deck'), 'partner sees only their own resources');
  const [download] = await Promise.all([ppage.waitForEvent('download'), ppage.click(`a[href="/partner/r/${resA}"]`)]);
  const dlPath = await download.path();
  check(download.suggestedFilename() === 'alpha-deck.pdf' && readFileSync(dlPath, 'utf8').includes('E2E alpha deck'), 'partner downloads the file');
  const other = await ppage.request.get(`${BASE}/partner/r/${resB}`);
  check(other.status() === 404, "partner cannot fetch another partner's file by id");
  await ppage.click('button:has-text("Sign out")');
  check(new URL(ppage.url()).pathname === '/partner-access/', 'partner sign-out returns to the public page');
  await pctx.close();
  await page.goto(`${BASE}/admin/partner-access-log`);
  const plog = await page.textContent('main');
  check(plog.includes('download') && plog.includes('Alpha deck') && plog.includes(`denied:${resB}`), 'access log records the download and the refused request');

  // Sprint 1 regression (06 P0-1): editing an existing resource or partner used to return HTTP 500.
  await page.goto(`${BASE}/admin/partner-resources/${resA}`);
  await page.fill('#f_title', 'Alpha deck v2');
  await page.locator('label.check', { hasText: 'Partner Bravo' }).locator('input').check();
  let editResp = await Promise.all([page.waitForNavigation(), page.click('form.form button[type=submit]')]).then(([nav]) => nav);
  check(editResp?.status() === 200 && /flash=rsaved/.test(page.url()) && (await page.textContent('h1')).includes('Alpha deck v2'), 'edit resource (retitle, assign another partner) saves', `${editResp?.status()} ${page.url()}`);
  await page.goto(`${BASE}/admin/partners`);
  await page.click('a:has-text("Partner Bravo")');
  const bravoId = Number(/partners\/(\d+)/.exec(page.url())?.[1]);
  await page.fill('#f_expires', '2099-12-31');
  await page.locator('label.check', { hasText: 'Bravo deck' }).locator('input').uncheck();
  editResp = await Promise.all([page.waitForNavigation(), page.click('form.form button[type=submit]')]).then(([nav]) => nav);
  check(editResp?.status() === 200 && /flash=saved/.test(page.url()) && await page.inputValue('#f_expires') === '2099-12-31' && !(await page.locator('label.check', { hasText: 'Bravo deck' }).locator('input').isChecked()), 'edit partner (expiry, unassign a resource) saves', `${editResp?.status()} ${page.url()}`);
  const bctx = await browser.newContext();
  const bpage = await bctx.newPage();
  await bpage.goto(`${BASE}/partner/login`);
  await bpage.fill('#p-username', 'e2e-bravo'); await bpage.fill('#p-password', pwB);
  await bpage.click('form button[type=submit]');
  await bpage.fill('#p-current', pwB); await bpage.fill('#p-password', 'copper meadow signal 83'); await bpage.fill('#p-confirm', 'copper meadow signal 83');
  await bpage.click('form button[type=submit]');
  const blist = await bpage.textContent('main');
  check(new URL(bpage.url()).pathname === '/partner/' && blist.includes('Alpha deck v2') && !blist.includes('Bravo deck'), 'partner sees the edited assignments');
  await page.goto(`${BASE}/admin/partners/${bravoId}`);
  await page.locator('input[name="active"]').uncheck();
  editResp = await Promise.all([page.waitForNavigation(), page.click('form.form button[type=submit]')]).then(([nav]) => nav);
  check(editResp?.status() === 200 && /Inactive/.test(await page.textContent('main')), 'deactivate partner saves');
  await bpage.goto(`${BASE}/partner/`);
  check(new URL(bpage.url()).pathname !== '/partner/', 'deactivated partner is signed out', bpage.url());
  await bctx.close();

  // ---------------------------------------------------------------- wave 2: case image and featured lists
  const pngPath = join(DATA, 'case-photo.png'); writeFileSync(pngPath, makePng(640, 360));
  await page.goto(`${BASE}/admin/cases/${SLUG}`);
  await page.setInputFiles('#f_image_file', pngPath);
  await page.click('form[action$="/image"] button[value="save"]');
  check(await page.locator('.error-summary', { hasText: 'alt text' }).count() === 1, 'image without alt text refused');
  await page.setInputFiles('#f_image_file', pngPath);
  await page.fill('#f_image_alt', 'Team reviewing a campaign dashboard');
  await page.click('form[action$="/image"] button[value="save"]');
  check(/Image saved/.test(await page.textContent('main')) && await page.locator('.thumb img').count() === 1, 'case image uploaded with alt text');
  await page.goto(`${BASE}/admin/featured`);
  const homeSel = page.locator('#f_list_home_0');
  const current = await homeSel.inputValue();
  const taken = await page.$$eval('select[id^="f_list_home_"]', (s) => s.map((x) => x.value));
  const nextHome = (await homeSel.locator('option').evaluateAll((o) => o.map((x) => x.value))).find((v) => v && !taken.includes(v));
  await homeSel.selectOption(nextHome);
  await page.click('.sticky-save button');
  check(/Featured cases saved/.test(await page.textContent('main')) && await page.locator('#f_list_home_0').inputValue() === nextHome && nextHome !== current, 'home featured list edited');
  check(await page.locator('select[id$="_also_0"]').count() > 0, 'also-see tiles are editable');

  // ---------------------------------------------------------------- wave 2: content editor
  const FAQ_MARK = `E2E question ${Date.now().toString(36)}?`;
  await page.goto(`${BASE}/admin/content/services/campaign-operations`);
  check(await page.locator('input[name="v:slug"]').count() === 0 && await page.locator('#f_seo-title').count() === 1, 'content form offers text fields, not structure');
  await page.fill('[name="l:faq.0.q"]', FAQ_MARK);
  await page.fill('#f_seo-title', 'x'.repeat(49));
  await page.click('.sticky-save button');
  check(await page.locator('.error-summary a[href="#f_seo-title"]').count() === 1, 'page title over 48 characters refused');
  await page.fill('#f_seo-title', 'HCP campaign build, QA and release operations');
  await page.fill('[name="l:faq.0.q"]', FAQ_MARK);
  await page.click('.sticky-save button');
  check(/Draft saved/.test(await page.textContent('main')), 'FAQ text saved as a draft');
  await page.goto(`${BASE}/admin/publish`);
  check(/Offering pages/.test(await page.textContent('.changes')), 'publish page lists the offering pages change');
  await page.click('form[action="/admin/publish/preview"] button', { noWaitAfter: true });
  await page.waitForURL(/flash=preview/, { timeout: 120000 });
  await page.goto(`${BASE}/admin/preview/what-we-do/campaign-operations/`);
  check((await page.content()).includes(FAQ_MARK), 'preview shows the edited FAQ');
  check(!(await publicText('/what-we-do/campaign-operations/')).text.includes(FAQ_MARK), 'FAQ edit not live before publishing');
  await page.goto(`${BASE}/admin/publish`);
  await page.click('form[action="/admin/publish"] button[type=submit]', { noWaitAfter: true });
  await page.waitForURL(/flash=published/, { timeout: 120000 });
  check((await publicText('/what-we-do/campaign-operations/')).text.includes(FAQ_MARK), 'published FAQ edit is on the public page');
  const casePage = (await publicText(`/case-studies/${SLUG}/`)).text;
  const imgSrc = /<figure class="case-image"><img src="(\/assets\/uploads\/[a-f0-9]{24}\.[a-f0-9]{10}\.png)" alt="Team reviewing a campaign dashboard" width="640" height="360"/.exec(casePage)?.[1];
  check(!!imgSrc && (await fetch(BASE + imgSrc)).status === 200, 'published case page shows the uploaded image (hashed name, alt, size)', imgSrc || 'missing');
  check((await publicText('/')).text.includes(`/case-studies/${nextHome}/`), 'home page shows the newly featured case');

  // Audit log records the journey.
  await page.goto(`${BASE}/admin/audit`);
  const audit = await page.textContent('main');
  for (const a of ['login.success', 'password.changed', 'case.update', 'publish', 'publish.rollback', 'lead.status', 'leads.export', 'partner.create', 'partner_resource.create', 'partner.update', 'partner_resource.update', 'content.update', 'case.image', 'featured.update', 'mfa.enabled', 'leads.export_denied', 'lead.reveal', 'dsar.create', 'dsar.export', 'dsar.erase']) check(audit.includes(a), `audit log has ${a}`);

  // Sign out invalidates the session.
  const before = (await context.cookies()).find((c) => c.name === 'ommo_admin');
  await page.click('.top__user button');
  check(new URL(page.url()).pathname === '/admin/login', 'sign-out returns to sign-in');
  r = await fetch(`${BASE}/admin`, { redirect: 'manual', headers: { cookie: `ommo_admin=${before.value}` } });
  check(r.status === 303, 'old session cookie no longer works after sign-out');

  // Sign-in again: the password is not enough any more (two-step verification).
  await page.fill('#email', 'e2e-admin@ommo.local'); await page.fill('#password', NEW_PASSWORD);
  await page.click('button[type=submit]');
  check(await page.locator('#code').count() === 1 && !(await context.cookies()).some((c) => c.name === 'ommo_admin'), 'after the password, a code is asked for (no session yet)');
  await page.fill('#code', '000000'); await page.click('button[type=submit]');
  check(/not correct/.test(await page.textContent('main')), 'a wrong code is refused');
  await page.fill('#code', recovery[0]); await page.click('button[type=submit]');
  check(new URL(page.url()).pathname === '/admin', 'a recovery code signs in');
  await page.goto(`${BASE}/admin/account/mfa`);
  check(/9 recovery codes left/.test(await page.textContent('main')), 'the used recovery code is gone');

  check(cspErrors.length === 0, 'no CSP violations on admin pages', cspErrors.slice(0, 3).join(' | '));
} catch (e) {
  failures++;
  console.error('E2E error:', e);
  console.error(srv.log().slice(-3000));
} finally {
  await browser.close();
  await srv.stop();
  if (!process.env.E2E_KEEP) rmSync(DATA, { recursive: true, force: true });
  else console.log(`Data kept in ${DATA}`);
}
console.log(`\nAdmin E2E: ${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
