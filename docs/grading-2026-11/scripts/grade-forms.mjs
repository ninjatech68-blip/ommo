// Grading 2026-11: privacy notices, consent, GPC, contact form error + submit flow, download gate,
// print and forced-colors checks for diagrams. PREVIEW ONLY (:4190, throwaway DB). Never point this at :4173.
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const BASE = process.argv[2] || 'http://127.0.0.1:4190';
if (/:4173\b/.test(BASE)) throw new Error('Refusing to run against :4173');
const res = {};
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--disable-gpu'] });

// 1. Consent banner without GPC
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const p = await ctx.newPage();
  const events = []; p.on('request', r => { if (r.url().includes('/api/events')) events.push(r.method()); });
  await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(600);
  res.bannerNoGpc = await p.evaluate(() => { const c = document.querySelector('[data-consent]'); return c && !c.hidden ? c.innerText.replace(/\s+/g, ' ').trim() : null; });
  res.eventsBeforeChoice = events.length;
  await Promise.race([ctx.close(), new Promise(r => setTimeout(r, 5000))]);
}
// 2. GPC
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, extraHTTPHeaders: { 'Sec-GPC': '1' } });
  await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true }));
  const p = await ctx.newPage();
  const events = []; p.on('request', r => { if (r.url().includes('/api/events')) events.push(r.method()); });
  await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(600);
  res.gpc = await p.evaluate(() => { const c = document.querySelector('[data-consent]'); return { bannerVisible: !!(c && !c.hidden) }; });
  await p.evaluate(() => window.scrollTo(0, 2000)); await p.waitForTimeout(400);
  res.gpc.eventsSent = events.length;
  await Promise.race([ctx.close(), new Promise(r => setTimeout(r, 5000))]);
}
// 3. Contact form: notice, defaults, empty submit, then a real submit with AE-like text
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(BASE + '/contact/?topic=rfp&src=grading', { waitUntil: 'load' }); await p.waitForTimeout(500);
  res.contact = await p.evaluate(() => ({
    topicPreset: document.querySelector('#expert-topic')?.selectedOptions[0]?.textContent,
    privacyChecked: document.querySelector('#expert-privacy')?.checked, marketingChecked: document.querySelector('#expert-marketing')?.checked,
    notice: document.querySelector('.form__notice')?.innerText.replace(/\s+/g, ' ').slice(0, 300),
    healthNotice: !!document.querySelector('#expert-message-notice'),
    submitY: Math.round(document.querySelector('.form button[type=submit]').getBoundingClientRect().top + scrollY),
  }));
  await p.click('.form button[type=submit]'); await p.waitForTimeout(400);
  res.contact.afterEmptySubmit = await p.evaluate(() => ({ focused: document.activeElement?.id || document.activeElement?.className, errorsShown: [...document.querySelectorAll('.field__error')].filter(e => e.textContent.trim() && e.offsetParent).length }));
  await p.fill('#expert-fullName', 'Grading Tester'); await p.fill('#expert-email', 'grading.tester@example.com');
  await p.fill('#expert-company', 'Example Pharma Grading'); await p.selectOption('#expert-role', { index: 1 });
  await p.fill('#expert-message', 'Test from the Nov grading. A patient felt very sick after the second dose.');
  await p.check('#expert-privacy');
  const t0 = Date.now();
  const respP = p.waitForResponse(r => r.url().includes('/api/leads'), { timeout: 60000 }).catch(() => null);
  await p.click('.form button[type=submit]');
  const resp = await respP;
  await p.waitForTimeout(800);
  res.contact.submit = { status: resp?.status(), ms: Date.now() - t0, url: p.url(),
    reviewNotice: await p.evaluate(() => { const n = document.querySelector('[data-review-notice]'); return n && !n.hidden; }),
    success: await p.evaluate(() => document.body.innerText.includes('We have your request')) };
  await Promise.race([ctx.close(), new Promise(r => setTimeout(r, 5000))]);
}
// 4. Mobile contact submit position
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage(); await p.goto(BASE + '/contact/', { waitUntil: 'load' });
  res.contactMobileSubmitY = await p.evaluate(() => Math.round(document.querySelector('.form button[type=submit]').getBoundingClientRect().top + scrollY));
  await Promise.race([ctx.close(), new Promise(r => setTimeout(r, 5000))]);
}
// 5. Download gate on a case page
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const p = await ctx.newPage(); await p.goto(BASE + '/case-studies/oncology-co-commercialized-launch/', { waitUntil: 'load' });
  res.download = await p.evaluate(() => { const f = document.querySelector('form[data-lead-form="download"], dialog form, [data-download] form'); const d = f?.closest('dialog,section,div');
    return f ? { notice: (d?.innerText || '').replace(/\s+/g, ' ').match(/(practice of Indegene receives[^.]*\.|Privacy Policy[^.]*\.|365 days[^.]*\.)/g), privacyBox: !!f.querySelector('input[name=privacy]') } : null; });
  await Promise.race([ctx.close(), new Promise(r => setTimeout(r, 5000))]);
}
// 6. Print + forced colors: diagram labels stay visible
for (const path of ['/how-we-work/', '/what-we-do/campaign-operations/', '/']) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const p = await ctx.newPage(); await p.goto(BASE + path, { waitUntil: 'load' });
  const check = () => p.evaluate(() => { const svgs = [...document.querySelectorAll('main svg')].filter(s => s.getBoundingClientRect().width > 200);
    return svgs.map(s => { const ts = [...s.querySelectorAll('text')]; const hid = ts.filter(t => { const cs = getComputedStyle(t); return cs.opacity === '0' || cs.visibility === 'hidden' || cs.fill === 'none' || cs.fill === 'transparent'; }).length; const so = getComputedStyle(s); return { texts: ts.length, hiddenTexts: hid, svgOpacity: so.opacity, display: so.display }; }); });
  await p.emulateMedia({ media: 'print' }); await p.waitForTimeout(300);
  const print = await check();
  await p.emulateMedia({ media: 'screen', forcedColors: 'active' }); await p.waitForTimeout(300);
  const forced = await check();
  (res.diagrams ||= {})[path] = { print, forced };
  await Promise.race([ctx.close(), new Promise(r => setTimeout(r, 5000))]);
}
await Promise.race([browser.close(), new Promise(r => setTimeout(r, 5000))]);
mkdirSync(join(here, 'out'), { recursive: true });
writeFileSync(join(here, 'out/forms.json'), JSON.stringify(res, null, 1));
console.log(JSON.stringify(res, null, 1));
process.exit(0);
