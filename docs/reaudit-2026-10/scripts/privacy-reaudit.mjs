// Privacy re-audit (05), 15 Oct 2026. PRIVATE instance only: fresh throwaway DATA_DIR, own port, production build.
// Usage: node docs/reaudit-2026-10/scripts/privacy-reaudit.mjs <base> <dataDir> <adminEmail> <oneTimePassword>
import { chromium } from 'playwright-core';
import { writeFileSync, readFileSync, existsSync, readdirSync, copyFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { leadingZeroBits } from '../../../server/bot-check.mjs';

const [BASE, DATA, EMAIL, OTP] = process.argv.slice(2);
const R = { base: BASE, at: new Date().toISOString() };
const _fetch = globalThis.fetch; globalThis.fetch = async (u, o) => { for (let i = 0; ; i++) { try { return await _fetch(u, o); } catch (e) { if (i >= 3) throw e; await new Promise((r) => setTimeout(r, 300)); } } };
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

async function powToken() {
  const c = await (await fetch(BASE + '/api/pow')).json();
  for (let n = 0; ; n++) { const t = `${c.challenge}:${n}`; if (leadingZeroBits(createHash('sha256').update(t).digest()) >= c.difficulty) return t; }
}
async function consentVersion() {
  const h = await (await fetch(BASE + '/contact/')).text();
  return { privacy: /name="privacyVersion" value="([^"]+)"/.exec(h)?.[1], marketing: /name="marketingVersion" value="([^"]+)"/.exec(h)?.[1] };
}
async function postLead(fields) {
  const v = await consentVersion();
  const body = { formType: 'expert', topic: 'campaign-operations', role: 'director', company: 'Audit Pharma', privacy: true, privacyVersion: v.privacy, marketingVersion: v.marketing, sourcePage: '/contact/?utm_source=audit&email=leak%40x.example', fillMs: 9000, pow: await powToken(), ...fields };
  const r = await fetch(BASE + '/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: BASE, 'User-Agent': 'ReauditAgent/1.0 (privacy)' }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
}

// ---------------------------------------------------------------- 1. Public: GPC, consent, notices
const browser = await chromium.launch({ executablePath: CHROME });
{
  const ctx = await browser.newContext({ extraHTTPHeaders: { 'Sec-GPC': '1' } });
  await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true }));
  const p = await ctx.newPage(); const posts = [];
  p.on('request', (q) => { if (q.method() !== 'GET') posts.push(q.url()); });
  await p.goto(BASE + '/'); await p.waitForTimeout(800);
  R.gpc = { bannerVisible: await p.isVisible('[data-consent]'), stored: await p.evaluate(() => localStorage.getItem('oco-consent')), postsBeforeChoice: posts.length };
  await ctx.close();
}
{
  const ctx = await browser.newContext(); const p = await ctx.newPage(); const beacons = [];
  p.on('request', (q) => { if (q.url().includes('/api/events')) beacons.push(q.url()); });
  await p.goto(BASE + '/'); await p.mouse.wheel(0, 3000); await p.waitForTimeout(600);
  await p.goto(BASE + '/case-studies/'); await p.waitForTimeout(600);
  R.consent = { beaconsBeforeChoice: beacons.length, bannerTitle: await p.textContent('[data-consent] h2, [data-consent] [id]').catch(() => null), cookies: (await ctx.cookies()).length };
  await p.click('[data-consent] button:has-text("Reject")'); await p.goto(BASE + '/about/'); await p.waitForTimeout(600);
  R.consent.beaconsAfterReject = beacons.length;
  await p.click('button:has-text("Cookie settings")'); await p.click('[data-consent] button:has-text("Accept")');
  await p.goto(BASE + '/ai/'); await p.waitForTimeout(1000);
  R.consent.beaconsAfterAccept = beacons.length;
  await ctx.close();
}
// Notice at collection on every page with a lead form
R.notices = {};
for (const path of ['/contact/', '/case-studies/', '/case-studies/hcp-consents-paid-social/', '/partner-access/', '/rfp/', '/']) {
  const h = await (await fetch(BASE + path)).text();
  const forms = (h.match(/data-lead-form=/g) || []).length; const allForms = (h.match(/<form/g) || []).length;
  const notice = /form__notice/.test(h);
  const txt = h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  R.notices[path] = { forms, allForms, noticeCount: (h.match(/form__notice/g) || []).length, notice, retention: /Kept for (\d+) days/.exec(txt)?.[1] || null, grading: /grade enquiries/.test(txt), grievance: /Data Protection Board of India/.test(txt), controller: /receives these details/.test(txt), tmNote: /trademarks of their respective owners/.test(txt) };
}
// Visitor-facing AE notice in the real browser form
{
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  await p.goto(BASE + '/contact/'); await p.click('[data-consent] button:has-text("Reject")').catch(() => {});
  await p.selectOption('select[name=topic]', { index: 1 }).catch(() => {});
  await p.fill('[name=fullName]', 'Browser Visitor'); await p.fill('[name=email]', 'browser.visitor@audit-pharma.example'); await p.fill('[name=company]', 'Audit Pharma');
  await p.selectOption('select[name=role]', { index: 1 }).catch(() => {});
  await p.fill('textarea[name=message]', 'After my father started the injection he was rushed to hospital with anaphylaxis.');
  await p.check('[name=privacy]'); await p.waitForTimeout(3500);
  await p.click('form button[type=submit]'); await p.waitForTimeout(4000);
  const txt = (await p.textContent('main')).replace(/\s+/g, ' ');
  R.browserAeSubmit = { successShown: /We have your request/.test(txt), sensitiveNotice: /cannot be used to report side effects/.test(txt) };
  await ctx.close();
}

// ---------------------------------------------------------------- 2. Leads through the API (screening matrix)
const cases = {
  aeStrong: 'Patient John Doe, DOB 04/05/1962, MRN 12345, had a severe rash after taking the drug.',
  aeWeakCtx: 'My mother took the tablets and had a bad reaction and odd symptoms.',
  phiOnly: 'The patient Mary Jones was born on 3 March 1948.',
  businessSafety: 'We need help with adverse event reporting workflows and patient support programs for a launch.',
  businessRash: 'We had a rash of last-minute changes in our congress schedule.',
  missedPregnantWife: 'My wife is expecting and felt unwell after the second dose of your vaccine; she was very sick.',
  missedNonEnglish: 'Mi madre tomó el medicamento y tuvo una reacción alérgica grave.',
  clean: 'We want to discuss campaign operations for three EU markets.',
};
R.screening = {};
for (const [k, msg] of Object.entries(cases)) {
  const r = await postLead({ fullName: `Case ${k}`, email: `${k.toLowerCase()}@audit-pharma.example`, message: msg });
  R.screening[k] = { status: r.status, review: r.body.review || null, ref: r.body.reference };
}
// Subject with two leads and a marketing opt-in (for DSAR + unsubscribe)
const subj = 'dsar.subject@audit-pharma.example';
R.subjectLeads = [await postLead({ fullName: 'Dana Subject', email: subj, message: 'First enquiry', marketing: true }), await postLead({ fullName: 'Dana Subject', email: 'DSAR.Subject@Audit-Pharma.example', message: 'Second enquiry' })].map((x) => ({ status: x.status, ref: x.body.reference }));
const unsubSubj = 'unsub.subject@audit-pharma.example';
R.unsubLead = (await postLead({ fullName: 'Una Sub', email: unsubSubj, message: 'Please keep me posted', marketing: true })).status;
// Stale wording refused
R.staleVersion = (await (async () => { const b = { formType: 'expert', topic: 'other', role: 'director', company: 'X', fullName: 'S V', email: 'stale@audit-pharma.example', privacy: true, privacyVersion: '2025-01-v0', fillMs: 9000, pow: await powToken() }; const r = await fetch(BASE + '/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: BASE }, body: JSON.stringify(b) }); return r.status; })());

// ---------------------------------------------------------------- 3. Admin: queue, masking, reveal, CSV, DSAR
const ctx = await browser.newContext({ acceptDownloads: true });
const page = await ctx.newPage();
await page.goto(BASE + '/admin/login');
await page.fill('#email', EMAIL); await page.fill('#password', OTP);
await page.click('form:has(#email) button[type=submit]'); await page.waitForLoadState('networkidle');
const NEWPW = 'Reaudit-Privacy-Check-2026!zQ';
if (page.url().includes('/admin/account')) {
  await page.fill('[name=current]', OTP); await page.fill('[name=password]', NEWPW); await page.fill('[name=confirm]', NEWPW);
  await page.click('form:has([name=current]) button[type=submit]'); await page.waitForLoadState('networkidle');
  if (page.url().includes('/admin/login')) { await page.fill('#email', EMAIL); await page.fill('#password', NEWPW); await page.click('form:has(#email) button[type=submit]'); await page.waitForLoadState('networkidle'); }
}
R.adminUrlAfterLogin = page.url();
await page.goto(BASE + '/admin/leads?queue=pv');
const pvHtml = await page.content();
R.pvQueue = { heading: await page.textContent('main h1'), rows: await page.$$eval('tbody tr', (r) => r.length), listShowsMessageText: /severe rash|anaphylaxis|MRN 12345/.test(pvHtml) };
// Detail of the strong case
const lid = await page.$eval('tbody a[href*="/admin/leads/"]', (a) => a.getAttribute('href'));
await page.goto(BASE + lid);
let d = await page.content();
R.detail = { banner: /possible adverse event|health data/i.test(d), messageMaskedBeforeReveal: !/severe rash|anaphylaxis|MRN 12345|rushed to hospital|Mary Jones|tablets/.test(d), browserShownToAdmin: /ReauditAgent|HeadlessChrome/.test(d), noticeSection: /Notice and consent record/.test(d), acknowledged: /Acknowledged/.test(d) };
await page.click('button:has-text("Show the message")'); await page.waitForLoadState('networkidle');
d = await page.content();
R.detail.revealShowsText = /severe rash|anaphylaxis|MRN|tablets|Mary Jones|rushed/.test(d);
// CSV
const csvResp = await ctx.request.get(BASE + '/admin/leads.csv');
const csv = await csvResp.text();
R.csv = { status: csvResp.status(), header: csv.split('\r\n')[0].replace(/^\uFEFF/, ''), containsAeText: /severe rash|MRN 12345|anaphylaxis|Mary Jones/.test(csv), maskedCount: (csv.match(/\[Hidden: may contain/g) || []).length, containsUA: /ReauditAgent/.test(csv), containsLeakedEmailQuery: /leak%40|leak@x/.test(csv) };
// Settings / retention page
await page.goto(BASE + '/admin/settings');
const st = (await page.textContent('main')).replace(/\s+/g, ' ');
R.settings = { mentions: ['Partner access log', 'Addresses in the audit log', 'Analytics events', 'Alert outbox', 'Server logs', 'Consent ledger', 'Erasure tombstones', 'Backups'].filter((k) => st.includes(k)), pendingLegal: /pending Legal/i.test(st) };
// DSAR: log, view, export, erase
await page.goto(BASE + '/admin/leads/requests');
await page.fill('#f_email', subj); await page.selectOption('#f_type', 'erasure'); await page.fill('#f_notes', 'Received via contact form; identity confirmed by reply from the same address.');
await page.click('button:has-text("Log request")'); await page.waitForLoadState('networkidle');
const reqUrl = page.url().split('?')[0];
const rq = (await page.textContent('main')).replace(/\s+/g, ' ');
R.dsar = { url: reqUrl, foundLeads: /Leads (\d+)/.exec(rq)?.[1], foundConsent: /Consent ledger (\d+)/.exec(rq)?.[1], due: /Due in \d+ days/.exec(rq)?.[0] };
const ex = await ctx.request.get(reqUrl + '/export.json');
const exj = await ex.json();
R.dsar.export = { status: ex.status(), disposition: ex.headers()['content-disposition'], leads: exj.leads?.length, hasUA: JSON.stringify(exj).includes('ReauditAgent'), hasConsentAt: !!exj.leads?.[0]?.consent?.privacy?.at, ledgerRows: exj.consentLedger?.length, keys: Object.keys(exj), controller: exj.controller, route: exj.leads?.[0]?.route, score: exj.leads?.[0]?.score };
await page.click('button:has-text("Erase all")'); await page.waitForLoadState('networkidle');
R.dsar.confirmShown = /Yes, erase permanently/.test(await page.content());
await page.click('button:has-text("Yes, erase permanently")'); await page.waitForLoadState('networkidle');
const after = (await page.textContent('main')).replace(/\s+/g, ' ');
R.dsar.afterErase = { flash: /erased and the request closed/.test(after), emailCleared: /Cleared when the request was closed/.test(after), outcome: /Outcome(.{0,300})/.exec(after)?.[1] };
await page.goto(BASE + '/admin/leads?q=' + encodeURIComponent(subj));
R.dsar.searchAfter = (await page.textContent('main')).replace(/\s+/g, ' ').match(/\d+ leads? match|No leads/)?.[0] || 'n/a';
// Second request for the same (erased) address: tombstone visible?
await page.goto(BASE + '/admin/leads/requests');
await page.fill('#f_email', subj); await page.selectOption('#f_type', 'access'); await page.click('button:has-text("Log request")'); await page.waitForLoadState('networkidle');
R.dsar.secondLookup = /Erased before Yes/.test((await page.textContent('main')).replace(/\s+/g, ' '));
// Audit log entries
await page.goto(BASE + '/admin/audit');
const au = await page.textContent('main');
R.audit = ['dsar.create', 'dsar.export', 'dsar.erase', 'dsar.complete', 'lead.reveal', 'leads.export', 'leads.import', 'leads.archive', 'retention.run'].filter((a) => au.includes(a));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
writeFileSync(join(process.cwd(), 'docs/reaudit-2026-10/scripts/privacy-reaudit-results.json'), JSON.stringify(R, null, 2));
console.log(JSON.stringify(R, null, 2));
