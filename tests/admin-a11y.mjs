// Admin and partner portal accessibility (Sprint 3, audits 02 #3-#11 and 06 P1-1/2/3/8, P2-8/9/10):
//  - axe-core (wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa) on every admin and partner page at 1440 and 390 px: 0 violations
//  - reflow at 320 and 720 px: no horizontal page scroll; every table named and inside a labelled scroll region
//  - keyboard walkthroughs: case editor (section index, focus never under the sticky bars, figure removal
//    with an announced confirm, reference warnings), publish (progress region, plain result), leads, partners
//  - session: the timeout warning dialog, "Stay signed in", sign-out with the changes kept and restored
//
//   node tests/admin-a11y.mjs
//   Env: A11Y_PORT (4194), CHROME, E2E_KEEP=1 keeps the temp data dir.
// Uses a throwaway DATA_DIR and its own site build (.out-admin-a11y/); local-data/ and dist/ are never touched.
import { chromium } from 'playwright-core';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { run as cli } from '../server/admin-cli.mjs';
import { startServer, until, solvePow } from './helpers/serve.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT_NAME = (process.env.A11Y_OUT || 'admin-a11y').replace(/[^a-z0-9-]/gi, '');   // A11Y_OUT=name: a separate build folder (parallel runs)
const DATA = mkdtempSync(join(tmpdir(), 'ommo-admin-a11y-'));
const AXE = readFileSync(join(ROOT, 'node_modules', 'axe-core', 'axe.min.js'), 'utf8');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const IDLE_MS = 30000;   // ADMIN_IDLE_MS of the short-idle server only: the warning opens 10 s before the idle sign-out
const PASSWORD = 'quiet harbour lantern 58';
const CASE = 'mid-year-vendor-transition';   // featured on Campaign Operations, figures 65% and 40%

let failures = 0; let passes = 0;
const check = (ok, name, detail = '') => { if (ok) { passes++; console.log(`  ok   ${name}`); } else { failures++; console.log(`  FAIL ${name}${detail ? ` -- ${detail}` : ''}`); } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

console.log('Building the isolated test site...');
const b = spawnSync(process.execPath, ['src/build.mjs'], { cwd: ROOT, env: { ...process.env, OMMO_OUT: OUT_NAME, OMMO_OUT_DIR: '', CONTENT_DIR: '', CONTENT_SOURCE: 'files', DATA_DIR: DATA }, encoding: 'utf8' });
if (b.status !== 0) { console.error(b.stdout, b.stderr); process.exit(1); }
let otp = '';
await cli(['create-admin', '--email', 'a11y@ommo.local', '--name', 'A11y Admin'], { dataDir: DATA, out: { log: (s) => { const m = /One-time password[^:]*: (\S+)/.exec(s); if (m) otp = m[1]; }, error: console.error } });

// A11Y_PORT is a preference: on a clash the helper moves to a free port; it waits for /healthz (no fixed sleeps).
// The main server keeps the normal 30-minute idle timeout: a publish can take a minute on a loaded machine,
// and a 30 s idle session expired in the middle of it (re-audit 07). Only the session-timeout section uses a
// second server on the same data with ADMIN_IDLE_MS=30 s (started there, on its own port).
const srv = await startServer({ port: Number(process.env.A11Y_PORT) || 0, env: { SITE_DIR: `.out-${OUT_NAME}`, DATA_DIR: DATA } });
const server = srv.child;
const BASE = srv.base;

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const cspErrors = [];
const watch = (p) => p.on('console', (m) => { if (m.type() === 'error' && /Content Security Policy|Refused to/i.test(m.text())) cspErrors.push(m.text()); });
const signIn = async (p) => { await p.fill('#email', 'a11y@ommo.local'); await p.fill('#password', PASSWORD); await p.click('form button[type=submit]'); };

const axe = async (p) => {
  await p.addScriptTag({ content: AXE });
  return p.evaluate(async (tags) => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] });
    return r.violations.map((v) => `${v.id}(${v.nodes.length}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')})`);
  }, TAGS);
};
// Page structure checks run on every page: unique ids, named landmarks/regions/tables, no JSON paths.
const structure = (p) => p.evaluate(() => {
  const out = [];
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
  const dup = [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))];
  if (dup.length) out.push(`duplicate ids: ${dup.join(', ')}`);
  for (const t of document.querySelectorAll('table')) {
    const named = (t.caption && t.caption.textContent.trim()) || t.getAttribute('aria-label') || t.getAttribute('aria-labelledby');
    if (!named) out.push('table without a name');
    const wrap = t.closest('.table-wrap');
    if (!wrap || wrap.getAttribute('role') !== 'region' || !wrap.getAttribute('aria-label') || wrap.tabIndex !== 0) out.push('table not in a labelled, focusable scroll region');
  }
  for (const s of document.querySelectorAll('section[aria-labelledby], nav, [role=region]')) {
    const id = s.getAttribute('aria-labelledby');
    if (id && !document.getElementById(id)) out.push(`aria-labelledby points nowhere: ${id}`);
    if (s.tagName === 'NAV' && !s.getAttribute('aria-label') && !id) out.push('unnamed nav');
  }
  const text = document.querySelector('main')?.innerText || '';
  if (/\b[a-z]+\[\d+\]|\.proof\.|featuredCases\./.test(text)) out.push('JSON path shown to the user');
  for (const c of document.querySelectorAll('.counter')) if (c.getAttribute('aria-live')) out.push('counter is a live region');
  return out;
});
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

try {
  // ---------------------------------------------------------------- set-up: admin, content, lead, partners
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); watch(page);
  await page.goto(`${BASE}/admin/login`);
  await page.fill('#email', 'a11y@ommo.local'); await page.fill('#password', otp); await page.click('form button[type=submit]');
  await page.fill('#f_current', otp); await page.fill('#f_password', PASSWORD); await page.fill('#f_confirm', PASSWORD);
  await page.click('form.form button[type=submit]');
  check(new URL(page.url()).pathname === '/admin', 'signed in with a new password');

  const consentV = JSON.parse(readFileSync(join(ROOT, 'content', 'site.json'), 'utf8')).consentText.version;
  const ch = await (await fetch(`${BASE}/api/pow`)).json();
  const lz = (buf) => { let n = 0; for (const x of buf) { if (x === 0) { n += 8; continue; } return n + Math.clz32(x) - 24; } return n; };
  const nonce = (await solvePow(ch.challenge, ch.difficulty)).split(':').pop();   // non-blocking (helpers/serve.mjs)
  const lr = await fetch(`${BASE}/api/leads`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ formType: 'expert', fullName: 'Ada Buyer', email: 'ada@examplepharma.com', company: 'Example Pharma', role: 'director', topic: 'campaign-operations', message: 'Interested.', privacy: true, privacyVersion: consentV, fillMs: 9000, pow: `${ch.challenge}:${nonce}` }) });
  const leadRef = (await lr.json()).reference;
  await page.goto(`${BASE}/admin/leads`);
  const leadHref = await page.locator(`a:has-text("${leadRef}")`).getAttribute('href');

  // 12 partners, so the assignment list gets its filter box (more than 10).
  const partnerPw = {};
  for (let i = 1; i <= 12; i++) {
    const u = `a11y-p${String(i).padStart(2, '0')}`;
    await page.goto(`${BASE}/admin/partners/new`);
    await page.fill('#f_name', `Partner ${String(i).padStart(2, '0')}`); await page.fill('#f_organisation', i === 7 ? 'Zephyr Health' : `Org ${i}`); await page.fill('#f_username', u);
    await page.click('form.form button[type=submit]');
    partnerPw[u] = (await page.textContent('.secret')).trim();
  }
  await page.goto(`${BASE}/admin/partners`);
  const p7 = await page.locator('a:has-text("Partner 07")').getAttribute('href');
  const p7id = Number(/\d+$/.exec(p7)[0]);
  // Partners: arriving from a partner's page ticks that partner; the filter narrows the list.
  await page.goto(BASE + p7);
  await page.click(`a[href="/admin/partner-resources/new?partner=${p7id}"]`);
  check(await page.locator(`input[name="partners"][value="${p7id}"]`).isChecked() && await page.locator('input[name="partners"]:checked').count() === 1, 'new resource from a partner page ticks that partner only');
  // The filter box is revealed by admin.js (deferred): wait for it rather than reading it at once.
  check(await page.locator('#rf-filter').waitFor({ state: 'visible', timeout: 10000 }).then(() => true, () => false), 'partner filter box shown (12 partners)');
  await page.fill('#rf-filter', 'zephyr');
  const visible = await page.locator('#rf-filter-list label.check:visible').count();
  check(visible === 1 && /Showing 1 of 12/.test(await page.textContent('[data-filter-count]')), 'filter narrows the partner list (ticked partner kept)', String(visible));
  await page.fill('#rf-filter', '');
  writeFileSync(join(DATA, 'deck.pdf'), '%PDF-1.4\n% a11y deck\n');
  await page.fill('#f_title', 'A11y deck'); await page.check('input[name="kind"][value="file"]'); await page.setInputFiles('#f_file', join(DATA, 'deck.pdf'));
  await page.click('form.form button[type=submit]');
  const resId = Number(/partner-resources\/(\d+)/.exec(page.url())?.[1]);
  check(resId > 0, 'resource created for the partner');

  // ---------------------------------------------------------------- case editor: keyboard walkthrough
  await page.goto(`${BASE}/admin/cases/${CASE}`);
  const toc = await page.$$eval('nav.toc a', (a) => a.map((x) => x.textContent.trim()));
  check(['Identity', 'Classification', 'Story', 'Figures', 'Sources and verification', 'Visual brief', 'Image', 'Status'].every((s) => toc.includes(s)), 'case form has a section index', toc.join(', '));
  await page.focus('nav.toc a[href="#g-figures"]'); await page.keyboard.press('Enter');
  await wait(300);
  const figTop = await page.evaluate(() => { const h = document.getElementById('g-figures').getBoundingClientRect(); const t = document.querySelector('.toc').getBoundingClientRect(); return { h: h.top, tocBottom: t.bottom }; });
  check(figTop.h >= figTop.tocBottom - 1, 'index link scrolls to Figures, heading not under the sticky index', JSON.stringify(figTop));
  check(/Shown on:.*Campaign Operations page: featured proof/.test(await page.textContent('#fig_refs_0')), 'figure 1 says where it is shown, in plain language');
  // Tab through the whole form: no focused element is hidden under the save bar or the index (2.4.11).
  await page.focus('#f_slug');
  let covered = []; let stops = 0;
  for (let i = 0; i < 160; i++) {
    await page.keyboard.press('Tab'); stops++;
    const c = await page.evaluate(() => {
      const e = document.activeElement; if (!e || e === document.body) return null;
      const r = e.getBoundingClientRect(); const hits = [];
      for (const sel of ['.sticky-save', '.toc']) { const s = document.querySelector(sel); if (!s || s.contains(e) || getComputedStyle(s).position !== 'sticky') continue; const q = s.getBoundingClientRect(); if (r.top >= q.top - 1 && r.bottom <= q.bottom + 1) hits.push(`${sel}:${e.id || e.name || e.tagName}`); }
      return hits.join(' ');
    });
    if (c) covered.push(c);
    if (await page.evaluate(() => document.activeElement?.closest('.sticky-save'))) break;
  }
  check(covered.length === 0 && stops > 40, `keyboard: ${stops} tab stops in the case form, none hidden under a sticky bar`, covered.slice(0, 4).join(' | '));
  // Counter: linked to the field, announces only when crossing the limit.
  const describedBy = await page.getAttribute('#f_cardTitle', 'aria-describedby');
  check(/f_cardTitle-count/.test(describedBy || ''), 'counter linked with aria-describedby');
  const oldTitle = await page.inputValue('#f_cardTitle');
  const listen = () => page.evaluate(() => { window.__said = []; new MutationObserver(() => { const t = document.getElementById('admin-status').textContent; if (t) window.__said.push(t); }).observe(document.getElementById('admin-status'), { childList: true, characterData: true, subtree: true }); });
  await listen();
  await page.fill('#f_cardTitle', 'x'.repeat(47)); await page.type('#f_cardTitle', 'yyy'); await wait(200);
  await page.press('#f_cardTitle', 'Backspace'); await page.press('#f_cardTitle', 'Backspace'); await wait(200);
  const said = await page.evaluate(() => window.__said);
  check(said.filter((s) => /over the limit/.test(s)).length === 1 && said.some((s) => /back within/.test(s)) && said.length <= 3, 'counter announces only when the limit is crossed', said.join(' | '));
  await page.fill('#f_cardTitle', oldTitle);
  // Reference warning while editing a referenced value.
  await page.fill('#fig_value_0', '66%'); await page.dispatchEvent('#fig_value_0', 'change');
  check(await page.isVisible('#fig_warn_0') && /still show "65%"/.test(await page.textContent('#fig_warn_0')) && /fig_warn_0/.test(await page.getAttribute('#fig_value_0', 'aria-describedby')), 'changing a referenced figure shows a plain warning linked to the field');
  await page.fill('#fig_value_0', '65%'); await page.dispatchEvent('#fig_value_0', 'change');
  check(await page.isHidden('#fig_warn_0'), 'warning hidden again when the value is restored');
  // Clearing a figure's value and label is refused; nothing is dropped.
  const before = await page.$$eval('input[name^="fig_value_"]', (x) => x.map((i) => i.value).filter(Boolean));
  await page.fill('#fig_value_1', ''); await page.fill('#fig_label_1', '');
  await page.click('.sticky-save button');
  check(/Figure 2 needs a value and a label/.test(await page.textContent('.error-summary')), 'clearing figure 2 is refused with a validation error');
  check(await page.inputValue('#fig_value_2').then((v) => v === (before[2] || '')), 'later figures keep their slots after the error');
  await page.goto(`${BASE}/admin/cases/${CASE}`);
  const after = await page.$$eval('input[name^="fig_value_"]', (x) => x.map((i) => i.value).filter(Boolean));
  check(JSON.stringify(after) === JSON.stringify(before), 'nothing saved: the figures are unchanged', after.join(','));
  // Remove figure: in-page confirm, announced; the second press removes it (the case has no other use of figure 2's value? 40% is used by featured proof)
  await page.fill('#f_summary', `${await page.inputValue('#f_summary')} Edited.`);
  await listen();
  await page.focus('button[name="fig_remove"][value="1"]'); await page.keyboard.press('Enter'); await until(() => page.evaluate(() => /Press the button again/.test(window.__said.join(' '))), { timeoutMs: 10000 });
  const armed = await page.evaluate(() => window.__said.join(' '));
  check(/Remove figure 2 \(40%\).*Press the button again/.test(armed) && /Press again to confirm/.test(await page.textContent('button[value="1"][data-confirm]')), 'confirm state announced in the status region', armed);
  await page.keyboard.press('Enter');
  await page.waitForURL(/flash=saved/);
  const left = await page.$$eval('input[name^="fig_value_"]', (x) => x.map((i) => i.value).filter(Boolean));
  check(left.length === before.length - 1 && !left.includes('40%') && /Edited\.$/.test(await page.inputValue('#f_summary')), 'confirmed: figure 2 removed, the other edit saved too', left.join(','));
  check(/Featured cases page/.test(await page.textContent('main')) && !/services\[/.test(await page.textContent('main')), 'warning about the featured proof is in plain language');
  // Publish is now blocked; the message names the page, not a path.
  await page.goto(`${BASE}/admin/publish`);
  const blocked = await page.textContent('.notice--error');
  check(/Campaign Operations page: featured proof shows the figure "40%"/.test(blocked) && !/\w\[\d+\]/.test(blocked), 'publish block names the page and section', blocked.slice(0, 160));
  // Without JavaScript: "Remove figure" asks on a server-rendered panel first.
  const nojs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 }, storageState: await ctx.storageState() });
  const np = await nojs.newPage();
  await np.goto(`${BASE}/admin/cases/${CASE}`);
  await np.click('button[name="fig_remove"][value="0"]');
  check(await np.locator('#fig_confirm').count() === 1 && /Remove figure 1 \(65%\)/.test(await np.textContent('#fig_confirm')), 'no JavaScript: removal asks for confirmation first');
  await np.click('button[name="fig_keep"]');
  check(await np.locator('#fig_confirm').count() === 0 && await np.inputValue('#fig_value_0') === '65%', 'no JavaScript: "Keep figure" keeps it');
  await nojs.close();
  // Put figure 2 back (restores publishability for the progress test).
  await page.goto(`${BASE}/admin/cases/${CASE}`);
  const slot = (await page.$$eval('input[name^="fig_value_"]', (x) => x.findIndex((i) => !i.value)));
  await page.fill(`#fig_value_${slot}`, '40%'); await page.fill(`#fig_label_${slot}`, 'faster time to market');
  await page.click('.sticky-save button'); await page.waitForURL(/flash=saved/);

  // ---------------------------------------------------------------- publish: progress region and plain result
  await page.goto(`${BASE}/admin/publish`);
  check(/usually takes under a minute/i.test(await page.textContent('main')) && !/10 seconds/.test(await page.textContent('main')), 'time estimate is honest: usually under a minute');
  // The page cannot be queried while the publish POST is pending, so the progress region's state
  // is recorded into sessionStorage (it survives the navigation to the result).
  await page.evaluate(() => {
    sessionStorage.removeItem('a11yProgress');
    const region = document.getElementById('build-progress'); const l = region.querySelector('[data-progress-live]');
    const rec = () => sessionStorage.setItem('a11yProgress', JSON.stringify({ shown: !region.hidden, focused: document.activeElement === region, polite: l.getAttribute('aria-live'), live: [...JSON.parse(sessionStorage.getItem('a11yProgress') || '{"live":[]}').live, l.textContent].filter((x, i, a) => x && a.indexOf(x) === i), steps: [...region.querySelectorAll('li')].map((li) => li.textContent.replace(/\s+/g, ' ').trim()), elapsed: region.querySelector('[data-progress-elapsed]').textContent }));
    new MutationObserver(rec).observe(region, { attributes: true, childList: true, characterData: true, subtree: true });
  });
  await page.focus('form[action="/admin/publish"] button[type=submit]');
  await page.keyboard.press('Enter');
  await page.waitForURL(/flash=published/, { timeout: 120000 });
  const prog = await page.evaluate(() => JSON.parse(sessionStorage.getItem('a11yProgress') || 'null'));
  check(prog && prog.shown && prog.focused && prog.polite === 'polite', 'progress region shown, focused, polite live region', JSON.stringify(prog)?.slice(0, 200));
  check(prog && prog.live.some((t) => /usually takes under a minute/.test(t)) && prog.live.some((t) => /^Step \d of 4: /.test(t)) && prog.steps.length === 4, 'progress announces the steps', prog?.live.join(' | '));
  check(prog && /Elapsed: \d+ seconds/.test(prog.elapsed), 'elapsed time shown', prog?.elapsed);
  const result = await page.textContent('.notice--success');
  check(/Published\. Release #\d+ is live \(it took \d+\.\d seconds\)/.test(result) && /What changed: Case studies/.test(result), 'plain-language success summary with the time', result.trim().slice(0, 120));
  check(await until(() => page.evaluate(() => document.activeElement?.classList.contains('notice--success')), { timeoutMs: 10000 }), 'focus moves to the result');
  const st = await (await page.request.get(`${BASE}/admin/publish/status`)).json();
  check(st.progress && st.progress.ok === true && st.progress.steps.map((s) => s.label).join('>') === 'Check the drafts>Export the drafts>Build the site>Put the new build live' && st.progress.steps.every((s) => s.state === 'done'), 'status endpoint reports check > export > build > swap, all done', JSON.stringify(st.progress?.steps?.map((s) => s.state)));

  // ---------------------------------------------------------------- leads: keyboard
  await page.goto(BASE + leadHref);
  await page.focus('button[name="status"][value="contacted"]'); await page.keyboard.press('Enter');
  await page.waitForURL(/flash=status/);
  check(/Contacted/.test(await page.textContent('main')), 'lead status changed with the keyboard');

  // ---------------------------------------------------------------- axe, structure and reflow on every page
  const adminPages = ['/admin', '/admin/cases', `/admin/cases/${CASE}`, '/admin/cases/new', '/admin/featured', '/admin/content', '/admin/content/services', '/admin/content/services/campaign-operations', '/admin/content/site',
    '/admin/leads', leadHref, '/admin/partners', '/admin/partners/new', p7, '/admin/partner-resources', '/admin/partner-resources/new', `/admin/partner-resources/${resId}`, '/admin/partner-access-log', '/admin/publish', '/admin/settings', '/admin/audit', '/admin/account', '/admin/account/mfa'];
  const state = await ctx.storageState();
  const scan = async (label, ctxOpts, paths, prep) => {
    for (const width of [1440, 390]) {
      const c = await browser.newContext({ ...ctxOpts, viewport: { width, height: 900 }, bypassCSP: true });
      const p = await c.newPage(); watch(p);
      for (const path of paths) {
        if (prep) await prep(p, path); else await p.goto(BASE + path);
        const v = await axe(p);
        check(v.length === 0, `axe ${width}px ${label} ${path}`, v.join(' '));
        const s = await structure(p);
        if (width === 1440) check(s.length === 0, `structure ${label} ${path}`, s.join('; '));
      }
      await c.close();
    }
  };
  await scan('admin', { storageState: state }, adminPages);
  // The timeout dialog itself (open, as a user would meet it).
  {
    const c = await browser.newContext({ storageState: state, viewport: { width: 390, height: 844 }, bypassCSP: true }); const p = await c.newPage();
    await p.goto(`${BASE}/admin/cases/${CASE}`);
    await p.evaluate(() => document.getElementById('idle-dialog').showModal());
    const v = await axe(p); check(v.length === 0, 'axe 390px timeout dialog open', v.join(' '));
    await c.close();
  }
  await scan('anon', {}, ['/admin/login', '/partner/login']);
  await scan('partner-error', {}, ['/partner/login'], async (p) => { await p.goto(`${BASE}/partner/login`); await p.fill('#p-username', 'a11y-p07'); await p.fill('#p-password', 'wrong password'); await p.click('form button[type=submit]'); });
  // Partner portal: error focus, then a signed-in partner.
  {
    const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, bypassCSP: true }); const p = await c.newPage();
    await p.goto(`${BASE}/partner/login`);
    await p.fill('#p-username', 'a11y-p07'); await p.fill('#p-password', 'not the password'); await p.click('form button[type=submit]');
    // autofocus is applied after the page loads; under load the click can return first, so poll (10 s).
    check(await until(() => p.evaluate(() => document.activeElement?.id === 'signin-error'), { timeoutMs: 10000 }), 'partner sign-in error summary receives focus');
    await p.fill('#p-username', 'a11y-p07'); await p.fill('#p-password', partnerPw['a11y-p07']); await p.click('form button[type=submit]');
    await p.fill('#p-current', partnerPw['a11y-p07']); await p.fill('#p-password', 'x'); await p.fill('#p-confirm', 'y'); await p.click('form button[type=submit]');
    check(await until(() => p.evaluate(() => document.activeElement?.id === 'pw-errors'), { timeoutMs: 10000 }), 'partner password errors receive focus');
    let v = await axe(p); check(v.length === 0, 'axe 1440px partner password errors', v.join(' '));
    await p.fill('#p-current', partnerPw['a11y-p07']); await p.fill('#p-password', 'lilac orchard engine 34'); await p.fill('#p-confirm', 'lilac orchard engine 34'); await p.click('form button[type=submit]');
    check(new URL(p.url()).pathname === '/partner/' && /A11y deck/.test(await p.textContent('main')), 'partner signed in and sees the assigned resource');
    for (const width of [1440, 390]) { await p.setViewportSize({ width, height: 900 }); await p.goto(`${BASE}/partner/`); v = await axe(p); check(v.length === 0, `axe ${width}px partner /partner/`, v.join(' ')); await p.goto(`${BASE}/partner/password`); v = await axe(p); check(v.length === 0, `axe ${width}px partner /partner/password`, v.join(' ')); }
    for (const width of [320, 720]) { await p.setViewportSize({ width, height: 800 }); for (const path of ['/partner/', '/partner/password']) { await p.goto(BASE + path); const o = await overflow(p); check(o <= 0, `reflow ${width}px partner ${path}`, `${o}px wider`); } }
    await c.close();
  }
  // Reflow: 320 and 720 px, no horizontal page scroll; the navigation collapses behind a menu button.
  {
    const c = await browser.newContext({ storageState: state, viewport: { width: 320, height: 640 } }); const p = await c.newPage();
    for (const width of [320, 720]) {
      await p.setViewportSize({ width, height: 640 });
      for (const path of [...adminPages, '/admin/login']) { await p.goto(BASE + path); const o = await overflow(p); check(o <= 0, `reflow ${width}px ${path}`, `${o}px wider than the viewport`); }
    }
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.goto(`${BASE}/admin`);
    check(await p.isHidden('.menu-btn') && await p.isVisible('#admin-nav'), '1440px: no Menu button, navigation shown');
    await p.setViewportSize({ width: 320, height: 640 });
    await p.goto(`${BASE}/admin`);
    check(await p.isHidden('#admin-nav') && await p.isVisible('.menu-btn'), '320px: navigation collapsed behind the Menu button');
    await p.focus('.menu-btn'); await p.keyboard.press('Enter');
    check(await p.isVisible('#admin-nav') && await p.getAttribute('.menu-btn', 'aria-expanded') === 'true' && await p.evaluate(() => document.activeElement?.closest('#admin-nav') !== null), 'Menu opens the navigation and moves focus into it');
    await p.keyboard.press('Escape');
    check(await p.isHidden('#admin-nav') && await p.evaluate(() => document.activeElement?.classList.contains('menu-btn')), 'Escape closes the menu and returns focus');
    const nojs = await browser.newContext({ storageState: state, viewport: { width: 320, height: 640 }, javaScriptEnabled: false }); const q = await nojs.newPage();
    await q.goto(`${BASE}/admin`);
    check(await q.isVisible('#admin-nav') && (await overflow(q)) <= 0, 'without JavaScript the navigation stays visible and reflows');
    await nojs.close(); await c.close();
  }

  // ---------------------------------------------------------------- session timeout: warning, stay signed in, recovery
  {
    const short = await startServer({ env: { SITE_DIR: `.out-${OUT_NAME}`, DATA_DIR: DATA, ADMIN_IDLE_MS: String(IDLE_MS) } });
    const SB = short.base;
    const c = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage(); watch(p);
    try {
    await p.goto(`${SB}/admin/login`); await signIn(p); await p.waitForURL((u) => u.pathname === '/admin');
    await p.goto(`${SB}/admin/cases/${CASE}`);
    await p.fill('#f_therapyArea', 'Kept therapy area');
    await p.waitForSelector('#idle-dialog[open]', { timeout: IDLE_MS + 30000 });   // timers run late under load
    check(await p.evaluate(() => document.activeElement?.textContent.trim() === 'Stay signed in'), 'timeout warning opens as a modal dialog with focus on "Stay signed in"');
    const said = await p.textContent('[data-idle-live]');
    check(/You will be signed out in \d+ seconds?/.test(said), 'remaining time announced politely', said);
    await p.keyboard.press('Enter');
    await until(() => p.evaluate(() => !document.getElementById('idle-dialog').open && /still signed in/.test(document.getElementById('admin-status').textContent)), { timeoutMs: 15000 });
    check(!(await p.evaluate(() => document.getElementById('idle-dialog').open)) && /still signed in/.test(await p.textContent('#admin-status')), '"Stay signed in" keeps the session and closes the dialog');
    // Now let it expire: the dialog turns into "signed out" and offers to keep the changes.
    await p.waitForSelector('[data-idle-ended]:not([hidden])', { timeout: IDLE_MS + 90000 });   // generous: CI runs this beside other heavy suites
    check(await p.isVisible('[data-idle-keep]') && await p.evaluate(() => document.activeElement?.id === 'idle-ended-title'), 'after expiry the dialog says so and offers to keep the changes');
    await p.click('[data-idle-keep]');
    await p.waitForLoadState();
    check(/Your changes are kept/.test(await p.textContent('main')), 'expired save shows a page that keeps the changes (not plain text)');
    await p.click('a:has-text("Sign in again")');
    check(/get back the changes/.test(await p.textContent('main')), 'sign-in page says the changes will come back');
    await signIn(p);
    await p.waitForSelector('.notice--warn:has-text("unsaved changes are back")', { timeout: 30000 });
    check(new URL(p.url()).pathname === `/admin/cases/${CASE}` && await p.inputValue('#f_therapyArea') === 'Kept therapy area', 'after signing in the same form opens with the changes restored');
    await p.click('.sticky-save button'); await p.waitForURL(/flash=saved/);
    check(await p.inputValue('#f_therapyArea') === 'Kept therapy area', 'restored changes saved');
    // An expired POST outside the browser flow: HTML, not plain text.
    const db = new DatabaseSync(join(DATA, 'ommo.db')); db.exec('DELETE FROM sessions'); db.close();
    const r = await p.request.post(`${SB}/admin/featured`, { form: { _csrf: 'x', 'svc-campaign-operations_line': 'kept line' }, maxRedirects: 0 });
    check(r.status() === 401 && /text\/html/.test(r.headers()['content-type']) && /session has ended/.test(await r.text()), 'expired POST returns an HTML page (401), never plain text');
    } finally { await c.close(); await short.stop(); }
  }
  // ---------------------------------------------------------------- partner portal: idle warning (WCAG 2.2.1)
  {
    const short = await startServer({ env: { SITE_DIR: `.out-${OUT_NAME}`, DATA_DIR: DATA, PARTNER_IDLE_MS: String(IDLE_MS) } });
    // bypassCSP only so that axe can be injected; partner.js loading is proven by the dialog opening.
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, bypassCSP: true }); const p = await c.newPage(); watch(p);
    try {
      await p.goto(`${short.base}/partner/login`);
      await p.fill('#p-username', 'a11y-p07'); await p.fill('#p-password', 'lilac orchard engine 34'); await p.click('form button[type=submit]');
      await p.waitForURL((u) => u.pathname === '/partner/');
      check(await p.locator('#idle-dialog').count() === 1 && !(await p.evaluate(() => document.getElementById('idle-dialog').open)), 'partner: timeout dialog present, closed at first');
      await p.waitForSelector('#idle-dialog[open]', { timeout: IDLE_MS + 30000 });
      check(await p.evaluate(() => document.activeElement?.textContent.trim() === 'Stay signed in'), 'partner: warning opens as a modal dialog with focus on "Stay signed in"');
      check(/You will be signed out in \d+ seconds?/.test(await p.textContent('[data-idle-live]')), 'partner: remaining time announced politely', await p.textContent('[data-idle-live]'));
      const v = await (async () => { await p.addScriptTag({ content: AXE }); return p.evaluate(async (tags) => (await window.axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] })).violations.map((x) => x.id), TAGS); })();
      check(v.length === 0, 'axe 390px partner timeout dialog open', v.join(' '));
      const before = (await (await p.request.get(`${short.base}/partner/session/status`)).json()).remainingMs;
      await p.keyboard.press('Enter');
      await until(() => p.evaluate(() => !document.getElementById('idle-dialog').open && /still signed in/.test(document.getElementById('partner-status').textContent)), { timeoutMs: 15000 });
      const after = (await (await p.request.get(`${short.base}/partner/session/status`)).json()).remainingMs;
      check(!(await p.evaluate(() => document.getElementById('idle-dialog').open)) && /still signed in/.test(await p.textContent('#partner-status')) && after > before, 'partner: "Stay signed in" extends the session, closes the dialog and says so', `${before} -> ${after}`);
      await p.waitForSelector('[data-idle-ended]:not([hidden])', { timeout: IDLE_MS + 90000 });
      check(await p.evaluate(() => document.activeElement?.id === 'idle-ended-title') && await p.isVisible('#idle-dialog a[href="/partner/login"]'), 'partner: after expiry the dialog says so, focus on its heading, with a sign-in link');
      await p.goto(`${short.base}/partner/`);
      check(new URL(p.url()).pathname === '/partner/login', 'partner: the session really ended');
    } finally { await c.close(); await short.stop(); }
  }
  check(cspErrors.length === 0, 'no CSP violations', cspErrors.slice(0, 3).join(' | '));
} catch (e) {
  failures++;
  console.error('A11y test error:', e);
  console.error(srv.log().slice(-3000));
} finally {
  await browser.close();
  await srv.stop();
  if (!process.env.E2E_KEEP) rmSync(DATA, { recursive: true, force: true });
  else console.log(`Data kept in ${DATA}`);
}
console.log(`\nAdmin a11y: ${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
