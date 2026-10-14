// Admin manual checks: tables, error summary, counters, confirm buttons, sign-in autocomplete,
// and what happens to unsaved work when the session idles out (simulated by deleting the session row).
//   node docs/audit-2026-10/scripts/a11y-admin.mjs
import { chromium } from 'playwright-core';
import { DatabaseSync } from 'node:sqlite';
const BASE = 'http://127.0.0.1:4237'; const ST = 'docs/audit-2026-10/scripts/.state';
const DB = 'C:/Users/PIYUSH~1.SHA/AppData/Local/Temp/oco-a11y-audit/oco.db';
setTimeout(() => { console.log('GLOBAL TIMEOUT'); process.exit(2); }, 240000);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const ae = (p) => p.evaluate(() => { const e = document.activeElement; return `${e.tagName.toLowerCase()}#${e.id}.${e.className} "${(e.innerText || '').trim().slice(0, 50)}"`; });
async function t(name, fn) { try { console.log('##', name); await fn(); } catch (e) { console.log('  ERROR', e.message.split('\n')[0]); } }
const anon = await b.newContext(); const lp = await anon.newPage();
await t('admin sign-in form', async () => {
  await lp.goto(`${BASE}/admin/login`);
  console.log('  ', await lp.$$eval('input:not([type=hidden])', (e) => e.map((x) => `${x.id}:${x.type}:ac=${x.getAttribute('autocomplete')}:label=${x.labels?.length}`).join(' | ')));
  await lp.fill('#email', 'audit@oco.local'); await lp.fill('#password', 'wrong wrong wrong'); await lp.click('button[type=submit]');
  console.log('  after wrong pw focus:', await ae(lp), 'email kept:', await lp.inputValue('#email'));
  console.log('  CAPTCHA / cognitive test present:', await lp.$$eval('iframe, [class*=captcha]', (e) => e.length));
});
const ctx = await b.newContext({ storageState: `${ST}/admin.json`, viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); p.setDefaultTimeout(15000);
await t('tables', async () => {
  for (const u of ['/admin/cases', '/admin/leads', '/admin/partners', '/admin/publish', '/admin/audit']) {
    await p.goto(BASE + u);
    console.log(' ', u, await p.$$eval('table', (ts) => ts.map((t) => `caption=${!!t.caption}(${t.caption?.textContent.trim().slice(0, 30)}) aria-label=${t.getAttribute('aria-label')} thScope=${[...t.querySelectorAll('th')].filter((h) => h.scope).length}/${t.querySelectorAll('th').length} wrapFocusable=${t.closest('.table-wrap')?.tabIndex}`).join(' ; ')));
  }
});
await t('case edit: error summary, counters, sticky save', async () => {
  await p.goto(BASE + '/admin/cases/pain-relief-portfolio-market-share');
  console.log('  counter live region:', await p.$$eval('[data-counter-for]', (c) => c.slice(0, 2).map((x) => x.getAttribute('aria-live') + '/' + x.getAttribute('role') + ' linked=' + !!document.querySelector(`[aria-describedby~="${x.id}"]`)).join()));
  console.log('  unlabeled controls:', await p.$$eval('input:not([type=hidden]),select,textarea', (e) => e.filter((x) => !(x.labels && x.labels.length) && !x.getAttribute('aria-label') && !x.getAttribute('aria-labelledby')).map((x) => x.name).join(',') || 'none'));
  console.log('  required marking:', await p.$$eval('input[required],textarea[required]', (e) => e.length + ' required attrs'));
  const old = await p.inputValue('#f_cardTitle'); await p.fill('#f_cardTitle', 'x'.repeat(60)); await p.click('.sticky-save button'); await p.waitForTimeout(500);
  console.log('  after invalid save focus:', await ae(p));
  console.log('  invalid field:', await p.$eval('#f_cardTitle', (e) => e.getAttribute('aria-invalid') + ' describedby=' + e.getAttribute('aria-describedby') + ' -> ' + (e.getAttribute('aria-describedby') || '').split(' ').map((i) => document.getElementById(i)?.textContent.trim()).join(' / ')));
  console.log('  value kept after error:', (await p.inputValue('#f_cardTitle')).length === 60);
  // sticky save bar vs focused field near the bottom (2.4.11)
  const sticky = await p.$eval('.sticky-save', (e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return c.position + ' h=' + Math.round(r.height) + ' top=' + Math.round(r.top); });
  console.log('  sticky save:', sticky, 'scroll-padding-bottom:', await p.evaluate(() => getComputedStyle(document.documentElement).scrollPaddingBottom));
  let covered = 0, total = 0;
  await p.focus('#f_cardTitle');
  for (let i = 0; i < 120; i++) { await p.keyboard.press('Tab'); total++; const c = await p.evaluate(() => { const e = document.activeElement; const r = e.getBoundingClientRect(); const s = document.querySelector('.sticky-save'); if (!s || s.contains(e)) return 0; const q = s.getBoundingClientRect(); return r.top >= q.top - 1 && r.bottom <= q.bottom + 1 ? 2 : (r.bottom > q.top && r.top < q.bottom ? 1 : 0); }); if (c) covered++; if (c === 2) console.log('   fully under sticky bar:', await ae(p)); }
  console.log('  stops under sticky save bar:', covered, 'of', total);
  await p.fill('#f_cardTitle', old);
});
await t('confirm button announcement', async () => {
  await p.goto(BASE + '/admin/partners/2');
  const btn = p.locator('[data-confirm]').first();
  console.log('  confirm buttons:', await p.locator('[data-confirm]').count());
  if (await btn.count()) { await btn.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(200); console.log('  after first Enter text:', await btn.textContent(), 'live region near?', await btn.evaluate((e) => !!e.closest('[aria-live]'))); }
});
await t('session idle-out with unsaved edits (simulated)', async () => {
  console.log('  timeout warning code in admin.js:', /setTimeout\([^)]*(warn|expire|session)/i.test(await (await fetch(BASE + '/admin-assets/admin.js')).text()));
  await p.goto(BASE + '/admin/content/services/campaign-operations');
  const f = p.locator('textarea').first(); const before = await f.inputValue(); await f.fill(before + ' UNSAVED-EDIT');
  const db = new DatabaseSync(DB); db.exec(`DELETE FROM sessions WHERE user_id = (SELECT id FROM users WHERE email='audit@oco.local')`); db.close();
  const [resp] = await Promise.all([p.waitForNavigation().catch(() => null), p.click('.sticky-save button')]);
  await p.waitForTimeout(500);
  console.log('  submit after idle-out -> status', resp && resp.status(), 'url', p.url(), 'body:', (await p.textContent('body')).trim().slice(0, 120));
  await p.goBack().catch(() => {}); await p.waitForTimeout(500);
  console.log('  Back: edit still present?', await p.locator('textarea').first().inputValue().then((v) => v.includes('UNSAVED-EDIT')).catch(() => 'n/a'), 'url', p.url());
});
await b.close(); process.exit(0);
