// QA scratch: mobile contact form details.
import { chromium } from 'playwright-core';
const exe = process.env.BROWSER === 'msedge' ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FB = 'http://127.0.0.1:4191';
const b = await chromium.launch({ executablePath: exe });
const c = await b.newContext({ viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true });
await c.addInitScript(() => localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })));
const p = await c.newPage();
await p.goto(FB + '/contact/?topic=lifecycle-optimization');
console.log('small fonts:', JSON.stringify(await p.$$eval('form[data-lead-form="expert"] input:not([type=hidden]):not([type=radio]):not([type=checkbox]), form[data-lead-form="expert"] select, form[data-lead-form="expert"] textarea', (x) => x.map((e) => ({ n: e.name, fs: getComputedStyle(e).fontSize })).filter((s) => parseFloat(s.fs) < 16))));
console.log('honeypot:', JSON.stringify(await p.$eval('[name="website"]', (e) => { const r = e.getBoundingClientRect(); const w = e.closest('div,p,label'); return { x: r.x, y: r.y, w: r.width, h: r.height, tab: e.tabIndex, ariaHidden: e.closest('[aria-hidden]')?.getAttribute('aria-hidden'), autocomplete: e.autocomplete, wrapCls: w?.className }; })));
await p.fill('#expert-fullName', 'Quinn Lead'); await p.fill('#expert-email', 'm@examplepharma.com'); await p.fill('#expert-company', 'Example'); await p.selectOption('#expert-role', 'manager'); await p.check('#expert-privacy');
await p.waitForTimeout(2600);
await p.tap('form[data-lead-form="expert"] button[type="submit"]');
await p.waitForSelector('form[data-lead-form="expert"] .form__success:not([hidden])');
await p.waitForTimeout(800);
console.log('success:', JSON.stringify(await p.$eval('form[data-lead-form="expert"] .form__success', (e) => { const r = e.getBoundingClientRect(); const s = document.querySelector('.sticky-cta'); return { top: Math.round(r.top), bottom: Math.round(r.bottom), ih: innerHeight, focused: document.activeElement === e, scrollY: scrollY, sticky: s ? s.classList.contains('is-visible') : null }; })));
await p.screenshot({ path: process.env.OUT + '/m-contact-success.png' });
// rfp phone
await p.goto(FB + '/rfp/');
await p.fill('#rfp-phone', 'call me'); await p.press('#rfp-phone', 'Tab');
console.log('phone validity:', await p.$eval('#rfp-phone', (e) => { try { return JSON.stringify({ valid: e.validity.valid, pm: e.validity.patternMismatch }); } catch (x) { return 'THROWS ' + x.message; } }));
await b.close();
