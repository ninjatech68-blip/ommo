// Privacy & consent audit (05). Part A: read-only against the live server (no clicks on
// consent, no submissions). Part B: interactive consent + form tests against a PRIVATE
// server instance (own DATA_DIR copy, own port).
// Usage: node docs/audit-2026-10/scripts/privacy-audit.mjs <liveBase> <privateBase> <privateDataDir>
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const LIVE = process.argv[2] || 'http://127.0.0.1:4173';
const PRIV = process.argv[3];
const DATA = process.argv[4];
const OUT = 'docs/audit-2026-10/shots/privacy';
mkdirSync(OUT, { recursive: true });
const R = { live: {}, priv: {} };
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });

// ---------------------------------------------------------------- A. live, passive
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const reqs = [];
  page.on('request', (r) => reqs.push({ m: r.method(), u: r.url() }));
  const pages = ['/', '/contact/', '/rfp/', '/cookies/', '/trust/', '/case-studies/', '/partner-access/'];
  const headers = {};
  for (const p of pages) {
    const resp = await page.goto(LIVE + p, { waitUntil: 'networkidle' });
    if (p === '/') headers.home = resp.headers();
    await page.mouse.wheel(0, 4000); await page.waitForTimeout(400);
  }
  const hosts = [...new Set(reqs.map((r) => new URL(r.u).host))];
  R.live.hosts = hosts;
  R.live.postsBeforeConsent = reqs.filter((r) => r.m !== 'GET');
  R.live.cookies = await ctx.cookies();
  R.live.localStorage = await page.evaluate(() => Object.keys(localStorage));
  R.live.bannerVisible = await page.locator('[data-consent]').isVisible();
  R.live.csp = headers.home['content-security-policy'];
  R.live.referrerPolicy = headers.home['referrer-policy'];
  const pv = await ctx.request.get(LIVE + '/privacy/', { maxRedirects: 0 });
  R.live.privacyRedirect = [pv.status(), pv.headers().location];
  // Footer legal links
  await page.goto(LIVE + '/', { waitUntil: 'domcontentloaded' });
  R.live.footerLegal = await page.$$eval('.footer__legal a, .footer__legal button', (els) => els.map((e) => [e.textContent.trim(), e.getAttribute('href')]));
  R.live.footerCopyright = await page.$eval('.footer__legal p', (e) => e.textContent.trim());
  // Form fine print and consent defaults (no submission)
  await page.goto(LIVE + '/contact/', { waitUntil: 'domcontentloaded' });
  R.live.contactForm = await page.evaluate(() => {
    const f = document.querySelector('[data-lead-form="expert"]');
    const cb = [...f.querySelectorAll('input[type=checkbox]')].map((i) => ({ name: i.name || i.id, checked: i.checked, required: i.required, label: (document.querySelector(`label[for="${i.id}"]`) || {}).textContent?.trim() }));
    return { checkboxes: cb, fine: f.querySelector('.form__fine')?.textContent.trim(), notice: f.querySelector('.field__notice')?.textContent.trim(), privacyHref: f.querySelector('.field--check a')?.href,
      hiddenVersions: [...f.querySelectorAll('input[type=hidden][name$="Version"]')].map((i) => [i.name, i.value]) };
  });
  await page.screenshot({ path: join(OUT, 'live-contact-banner.png') });
  await ctx.close();
}

// ---------------------------------------------------------------- B. private instance, interactive
if (PRIV) {
  const eventsFile = join(DATA, 'events.jsonl');
  const evCount = () => (existsSync(eventsFile) ? readFileSync(eventsFile, 'utf8').trim().split('\n').filter(Boolean).length : 0);

  // B1. Banner geometry, reject parity, pre-consent silence, reject, reopen, accept
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const beacons = [];
  page.on('request', (r) => { if (r.url().includes('/api/events')) beacons.push({ t: Date.now(), body: r.postData() }); });
  await page.goto(PRIV + '/', { waitUntil: 'networkidle' });
  R.priv.buttons = await page.$$eval('[data-consent-choice]', (bs) => bs.map((b) => { const r = b.getBoundingClientRect(); const s = getComputedStyle(b); return { text: b.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height), bg: s.backgroundColor, color: s.color, cls: b.className }; }));
  R.priv.bannerText = await page.$eval('[data-consent]', (e) => e.innerText);
  R.priv.bannerRole = await page.$eval('[data-consent]', (e) => ({ tag: e.tagName, role: e.getAttribute('role'), modal: e.getAttribute('aria-modal') }));
  await page.screenshot({ path: join(OUT, 'priv-banner-1440.png') });
  await page.mouse.wheel(0, 5000); await page.waitForTimeout(300);
  await page.click('a[href="/what-we-do/"]').catch(() => {});
  await page.waitForLoadState('networkidle');
  R.priv.beaconsBeforeChoice = beacons.length;
  // Navigation without choice: banner still shown, nothing sent
  R.priv.bannerOnSecondPage = await page.locator('[data-consent]').isVisible();
  await page.click('[data-consent-choice="denied"]');
  R.priv.afterReject = { storage: await page.evaluate(() => localStorage.getItem('oco-consent')), banner: await page.locator('[data-consent]').isVisible() };
  await page.goto(PRIV + '/case-studies/', { waitUntil: 'networkidle' });
  await page.mouse.wheel(0, 5000); await page.waitForTimeout(500);
  R.priv.beaconsAfterReject = beacons.length;
  // Reopen via footer and accept
  await page.click('[data-consent-open]');
  R.priv.reopenFocus = await page.evaluate(() => document.activeElement?.getAttribute('data-consent-choice'));
  const before = evCount();
  await page.click('[data-consent-choice="granted"]');
  await page.waitForTimeout(600);
  await page.goto(PRIV + '/contact/?utm_source=x&email=leak%40example.com', { waitUntil: 'networkidle' });
  await page.mouse.wheel(0, 3000); await page.waitForTimeout(800);
  R.priv.beaconsAfterAccept = beacons.length;
  const lines = readFileSync(eventsFile, 'utf8').trim().split('\n').slice(before).map((l) => JSON.parse(l));
  R.priv.eventsStoredAfterAccept = lines.length;
  R.priv.eventKeys = [...new Set(lines.flatMap((e) => Object.keys(e)))];
  R.priv.eventLeak = lines.filter((e) => /leak|@|utm_source/.test(JSON.stringify(e)));
  R.priv.sampleEvent = lines[0];
  // Withdraw: reopen, reject, confirm silence
  await page.click('[data-consent-open]');
  await page.click('[data-consent-choice="denied"]');
  const n = beacons.length;
  await page.goto(PRIV + '/rfp/', { waitUntil: 'networkidle' }); await page.mouse.wheel(0, 5000); await page.waitForTimeout(500);
  R.priv.beaconsAfterWithdraw = beacons.length - n;
  R.priv.cookiesAll = await ctx.cookies();
  await ctx.close();

  // B2. GPC signal: is it honoured?
  {
    const c2 = await browser.newContext({ viewport: { width: 390, height: 844 }, extraHTTPHeaders: { 'Sec-GPC': '1' } });
    await c2.addInitScript(() => Object.defineProperty(navigator, 'globalPrivacyControl', { get: () => true }));
    const p2 = await c2.newPage();
    await p2.goto(PRIV + '/', { waitUntil: 'networkidle' });
    R.priv.gpc = { bannerShown: await p2.locator('[data-consent]').isVisible(), stored: await p2.evaluate(() => localStorage.getItem('oco-consent')) };
    const box = await p2.$eval('[data-consent]', (e) => { const r = e.getBoundingClientRect(); return { h: Math.round(r.height), vh: innerHeight }; });
    R.priv.mobileBanner = box;
    await p2.screenshot({ path: join(OUT, 'priv-banner-390.png') });
    await c2.close();
  }

  // B3. Forms (private instance only)
  {
    const c3 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p3 = await c3.newPage();
    await p3.goto(PRIV + '/contact/', { waitUntil: 'networkidle' });
    await p3.click('[data-consent-choice="denied"]');
    const fill = async (email, privacy, msg) => {
      await p3.goto(PRIV + '/contact/', { waitUntil: 'networkidle' });
      await p3.check('#expert-topic-0');
      await p3.fill('#expert-fullName', 'Audit Tester');
      await p3.fill('#expert-email', email);
      await p3.fill('#expert-company', 'Audit Pharma');
      await p3.selectOption('#expert-role', 'director');
      if (msg) await p3.fill('#expert-message', msg);
      if (privacy) await p3.check('#expert-privacy');
      await p3.waitForTimeout(2700);   // beat the time trap
      await p3.click('[data-lead-form="expert"] button[type=submit]');
      await p3.waitForTimeout(1200);
      return p3.evaluate(() => ({ summary: document.querySelector('.form__summary:not([hidden])')?.innerText || null, ok: !document.querySelector('.form__success').hidden, ref: document.querySelector('[data-ref]')?.textContent || null }));
    };
    R.priv.formNoPrivacy = await fill('a.tester@audit-pharma.example', false);
    R.priv.formFreeEmail = await fill('someone@gmail.com', true);
    R.priv.formPHI = await fill('a.tester@audit-pharma.example', true, 'Patient John Doe, DOB 01/02/1960, MRN 12345, had a severe rash after taking the drug.');
    await p3.screenshot({ path: join(OUT, 'priv-contact-success.png') });
    // Server-side: forged request without privacy version / stale version
    const api = async (body) => { const r = await c3.request.post(PRIV + '/api/leads', { headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: PRIV }, data: body }); return [r.status(), await r.json().catch(() => null)]; };
    const base = { formType: 'expert', topic: 'other', fullName: 'Forged Test', email: 'x@audit-pharma.example', company: 'Audit Pharma', role: 'other', fillMs: 9000, privacy: 'on', sourcePage: '/contact/?email=leak@example.com&utm_source=li' };
    R.priv.apiStaleVersion = await api({ ...base, privacyVersion: '2025-01-v0' });
    R.priv.apiNoPrivacy = await api({ ...base, privacy: undefined, privacyVersion: '2026-10-v2' });
    R.priv.apiOk = await api({ ...base, privacyVersion: '2026-10-v2', marketing: 'on', marketingVersion: '2026-10-v2' });
    R.priv.apiDownloadGmail = await api({ formType: 'download', email: 'someone@gmail.com', asset: 'case-study-compendium', privacy: 'on', privacyVersion: '2026-10-v2', fillMs: 9000 });
    await c3.close();
  }

  // B4. What was stored
  const db = new DatabaseSync(join(DATA, 'oco.db'));
  const rows = db.prepare("SELECT reference, form_type, email, data_json, consent_json, source_json, spam_json FROM leads WHERE email LIKE '%audit-pharma.example' OR email = 'someone@gmail.com' ORDER BY created_at").all();
  R.priv.stored = rows.map((r) => ({ ref: r.reference, form: r.form_type, data: JSON.parse(r.data_json), consent: JSON.parse(r.consent_json), source: JSON.parse(r.source_json), spam: JSON.parse(r.spam_json) }));
  R.priv.auditActions = db.prepare('SELECT action, COUNT(*) n FROM audit_log GROUP BY action').all();
  R.priv.accessLogRows = db.prepare('SELECT COUNT(*) n, MIN(at) first FROM partner_access_log').get();
  R.priv.sessionsWithIp = db.prepare('SELECT COUNT(*) n FROM sessions WHERE ip IS NOT NULL').get();
  R.priv.pragmaSecureDelete = db.prepare('PRAGMA secure_delete').get();
  R.priv.settings = db.prepare("SELECT key, value FROM settings WHERE key IN ('lead_retention_days','retention_last_run','lead_alert_to','leads_jsonl_imported')").all();
  db.close();
}

await browser.close();
writeFileSync('docs/audit-2026-10/scripts/privacy-results.json', JSON.stringify(R, null, 2));
console.log(JSON.stringify(R, null, 2));
