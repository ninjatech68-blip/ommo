// Contact simplification: after screenshots at 1440 and 390 (full page, reduced motion) plus a functional
// walk-through of the new form (topic select, ?topic= preselection, validation, success, CSP).
// Usage: node docs/visual-rollout/shoot-contact.mjs <base-url>   e.g. http://127.0.0.1:4197
import { chromium } from 'playwright-core';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
const BASE = process.argv[2] || 'http://127.0.0.1:4197';
const OUT = path.resolve(import.meta.dirname, 'shots-contact');
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const out = [];
const check = (name, ok, extra = '') => out.push(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' (' + extra + ')' : ''}`);
const backdate = (page) => page.$$eval('form[data-lead-form]', (fs) => fs.forEach((f) => f.setAttribute('data-opened', String(performance.now() - 10000))));

for (const [w, h, tag] of [[1440, 900, '1440'], [390, 844, '390']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.addInitScript(() => document.addEventListener('securitypolicyviolation', (e) => console.error('CSP ' + e.violatedDirective)));
  await page.goto(BASE + '/contact/', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => { const c = document.querySelector('[data-consent]'); if (c) c.hidden = true; });
  const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  check(`${tag}: no horizontal scroll`, sw[0] <= sw[1], sw.join('>'));
  await page.screenshot({ path: path.join(OUT, `after-${tag}.png`), fullPage: true });
  // Notice expanded, for review.
  await page.click('.form__notice-more summary');
  await page.locator('.contact__form').screenshot({ path: path.join(OUT, `after-${tag}-notice-open.png`) });
  check(`${tag}: no console, page or CSP errors`, errs.length === 0, errs.join(' | '));
  await ctx.close();
}

{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  // ?topic=rfp preselects the select
  await page.goto(BASE + '/contact/?topic=rfp');
  check('?topic=rfp preselects "RFP or vendor evaluation"', (await page.inputValue('#expert-topic')) === 'rfp');
  await page.goto(BASE + '/contact/?topic=measurement-analytics');
  check('Retired ?topic= maps to its offering', (await page.inputValue('#expert-topic')) === 'omnichannel-strategy-orchestration');
  check('No "Remember my details" box on the contact form', (await page.$$('#expert-remember, [data-remember]')).length === 0);
  check('Character counter hidden at rest', await page.isHidden('.field__count'));
  check('Adverse-event notice visible', await page.isVisible('#expert-message-notice'));
  check('Notice details closed by default, short line visible', (await page.isVisible('.form__notice-line')) && !(await page.$eval('.form__notice-more', (d) => d.open)));
  // validation
  await page.goto(BASE + '/contact/');
  await page.click('form[data-lead-form="expert"] button[type="submit"]');
  const items = await page.$$eval('.form__summary li', (l) => l.map((x) => x.textContent));
  check('Empty submit: error summary shown and focused', (await page.isVisible('.form__summary')) && (await page.evaluate(() => document.activeElement.classList.contains('form__summary'))), items.join(' / '));
  check('Topic error listed first, select aria-invalid', items[0] === 'Choose a topic.' && (await page.getAttribute('#expert-topic', 'aria-invalid')) === 'true');
  await page.click('.form__summary li a');
  check('Summary link focuses the topic select', await page.evaluate(() => document.activeElement.id === 'expert-topic'));
  await page.selectOption('#expert-topic', 'campaign-operations');
  await page.fill('#expert-fullName', 'Contact Tester');
  await page.fill('#expert-email', 'tester@gmail.com');
  await page.fill('#expert-company', 'Example Pharma');
  await page.selectOption('#expert-role', 'director');
  await page.check('#expert-privacy');
  await backdate(page);
  await page.click('form[data-lead-form="expert"] button[type="submit"]');
  await page.waitForSelector('#expert-email-err:not(:empty)');
  check('Server rejects a free email domain', /work email/.test(await page.textContent('#expert-email-err')));
  await page.fill('#expert-email', 'tester@examplepharma.com');
  await page.fill('#expert-message', 'x'.repeat(1700));
  check('Counter appears near the limit', await page.isVisible('.field__count'), await page.textContent('.field__count'));
  await page.fill('#expert-message', 'US launch, two markets, Q2.');
  check('Counter hides again', await page.isHidden('.field__count'));
  await page.click('form[data-lead-form="expert"] button[type="submit"]');
  await page.waitForSelector('form[data-lead-form="expert"] .form__success:not([hidden])', { timeout: 15000 });
  check('Lead submitted (topic campaign-operations)', /^IND-/.test(await page.textContent('[data-ref]')), await page.textContent('[data-ref]'));
  // ?topic=rfp submit
  await page.goto(BASE + '/contact/?topic=rfp');
  await page.fill('#expert-fullName', 'RFP Tester');
  await page.fill('#expert-email', 'rfp@examplepharma.com');
  await page.fill('#expert-company', 'Example Pharma');
  await page.selectOption('#expert-role', 'procurement');
  await page.check('#expert-privacy');
  await backdate(page);
  await page.click('form[data-lead-form="expert"] button[type="submit"]');
  await page.waitForSelector('form[data-lead-form="expert"] .form__success:not([hidden])', { timeout: 15000 });
  check('Lead submitted with ?topic=rfp', /^IND-/.test(await page.textContent('[data-ref]')), await page.textContent('[data-ref]'));
  await page.locator('.contact__form').screenshot({ path: path.join(OUT, 'after-1440-success.png') });
  check('No page errors in the form walk-through', errs.length === 0, errs.join(' | '));
  // error state screenshot
  await page.goto(BASE + '/contact/');
  await page.click('form[data-lead-form="expert"] button[type="submit"]');
  await page.locator('.contact__form').screenshot({ path: path.join(OUT, 'after-1440-errors.png') });
  await ctx.close();
}
await browser.close();
console.log(out.join('\n'));
process.exit(out.some((l) => l.startsWith('FAIL')) ? 1 : 0);
