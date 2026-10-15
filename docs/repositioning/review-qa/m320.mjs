// QA scratch: 320px success visibility and /rfp/ sticky CTA.
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const c = await b.newContext({ viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true });
await c.addInitScript(() => localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })));
const p = await c.newPage();
await p.goto('http://127.0.0.1:4191/contact/?topic=ai-cortex');
await p.fill('#expert-fullName', 'Quinn Lead'); await p.fill('#expert-email', 'm@examplepharma.com'); await p.fill('#expert-company', 'Example'); await p.selectOption('#expert-role', 'manager'); await p.check('#expert-privacy');
await p.waitForTimeout(2600); await p.tap('form[data-lead-form="expert"] button[type="submit"]');
await p.waitForSelector('form[data-lead-form="expert"] .form__success:not([hidden])'); await p.waitForTimeout(1200);
console.log('success 320:', JSON.stringify(await p.$eval('form[data-lead-form="expert"] .form__success', (e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), ih: innerHeight, focused: document.activeElement === e }; })));
const p2 = await c.newPage(); await p2.setViewportSize({ width: 320, height: 568 });
await p2.goto('http://127.0.0.1:4173/rfp/');
const hero = await p2.evaluate(() => { const h = document.querySelector('.hero .actions') || document.querySelector('.phero'); const r = h.getBoundingClientRect(); return { sel: h.className, top: Math.round(r.top), h: Math.round(r.height), doc: document.body.scrollHeight }; });
console.log('rfp observed hero:', JSON.stringify(hero));
for (const y of [1400, 2200, 4000]) { await p2.evaluate((y) => window.scrollTo(0, y), y); await p2.waitForTimeout(500); console.log('rfp scroll', y, 'sticky visible:', await p2.$eval('[data-sticky-cta]', (s) => s.classList.contains('is-visible'))); }
await b.close();
