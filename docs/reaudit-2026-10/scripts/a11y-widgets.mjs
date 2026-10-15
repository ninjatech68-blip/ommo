// Scripted widget checks: form focus ring, mega menu, offer panels (scroll + click), tabs, drawer,
// download dialog, hero video pause, form errors + autocomplete, partner sign-in.
//   node docs/audit-2026-10/scripts/a11y-widgets.mjs
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://127.0.0.1:4247';
setTimeout(() => { console.log('GLOBAL TIMEOUT'); process.exit(2); }, 420000);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const consent = () => { try { localStorage.setItem('oco-consent', JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() })); } catch (e) {} };
async function ctxPage(opts = {}) { const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts }); await c.addInitScript(consent); const p = await c.newPage(); p.setDefaultTimeout(15000); return [c, p]; }
const ae = (p) => p.evaluate(() => { const e = document.activeElement; return `${e.tagName.toLowerCase()}#${e.id} "${(e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 40)}"`; });
async function t(name, fn) { try { console.log('##', name); await fn(); } catch (e) { console.log('  ERROR', e.message.split('\n')[0]); } }

await t('form focus ring (contact)', async () => {
  const [c, p] = await ctxPage(); await p.goto(BASE + '/contact/');
  const s = () => p.$eval('#expert-email', (e) => { const c = getComputedStyle(e); return { b: c.borderColor, bw: c.borderWidth, sh: c.boxShadow, o: c.outlineStyle, tr: c.transition }; });
  console.log('  blurred', JSON.stringify(await s()));
  await p.focus('#expert-email'); await p.waitForTimeout(800); console.log('  focused', JSON.stringify(await s()));
  const ac = await p.$$eval('form[data-lead-form] input:not([type=hidden]), form[data-lead-form] select, form[data-lead-form] textarea', (els) => els.filter((e) => e.offsetParent).map((e) => `${e.name}:${e.type}:ac=${e.getAttribute('autocomplete')}:req=${e.required}:label=${!!(e.labels && e.labels.length)}:desc=${e.getAttribute('aria-describedby')}`));
  console.log('  fields', ac.join(' | '));
  await p.click('form[data-lead-form] button[type=submit]'); await p.waitForTimeout(600);
  console.log('  after empty submit focus:', await ae(p));
  console.log('  summary:', (await p.textContent('.form__summary')).replace(/\s+/g, ' ').slice(0, 300));
  console.log('  invalid fields:', await p.$$eval('[aria-invalid=true]', (e) => e.map((x) => x.id + '->' + x.getAttribute('aria-describedby')).join(', ')));
  const errLinked = await p.$$eval('[aria-invalid=true]', (els) => els.map((e) => (e.getAttribute('aria-describedby') || '').split(' ').map((id) => document.getElementById(id)?.textContent.trim()).filter(Boolean).join(' / ')).slice(0, 3));
  console.log('  error text exposed via describedby:', JSON.stringify(errLinked));
  await p.click('.form__summary a'); console.log('  summary link focuses:', await ae(p));
  await c.close();
});

await t('mega menu keyboard', async () => {
  const [c, p] = await ctxPage({ reducedMotion: 'reduce' }); await p.goto(BASE + '/');
  const btn = p.locator('[data-mega]').first(); await btn.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  console.log('  after Enter:', await btn.getAttribute('aria-expanded'), 'panel visible:', await p.locator('#' + await btn.getAttribute('aria-controls')).isVisible());
  await p.keyboard.press('Tab'); console.log('  Tab ->', await ae(p));
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); console.log('  Esc -> expanded', await btn.getAttribute('aria-expanded'), 'focus', await ae(p));
  await p.keyboard.press('Space'); await p.waitForTimeout(200); console.log('  Space -> expanded', await btn.getAttribute('aria-expanded'));
  let n = 0; while (n < 60) { await p.keyboard.press('Tab'); n++; if (await btn.getAttribute('aria-expanded') === 'false') break; }
  console.log('  tabbed out of panel after', n, 'stops; closed:', await btn.getAttribute('aria-expanded'), 'focus', await ae(p));
  console.log('  buttons:', await p.$$eval('[data-mega]', (b) => b.map((x) => `${x.textContent.trim()} haspopup=${x.getAttribute('aria-haspopup')}`).join(' | ')));
  await c.close();
});

await t('offer panels scroll mode (1440, motion on)', async () => {
  const [c, p] = await ctxPage({ reducedMotion: 'no-preference' }); await p.goto(BASE + '/what-we-do/'); await p.waitForTimeout(800);
  console.log('  mode:', await p.getAttribute('[data-offer]', 'data-offer-mode'));
  const b = p.locator('.offer__trigger'); const n = await b.count();
  console.log('  triggers:', await b.evaluateAll((x) => x.map((e) => `${e.tagName}:${e.getAttribute('aria-expanded')}:${e.getAttribute('aria-disabled')}`).join(' ')));
  await b.nth(0).focus(); await p.keyboard.press('ArrowDown'); console.log('  ArrowDown ->', await ae(p));
  await p.keyboard.press('Enter'); await p.waitForTimeout(2000);
  console.log('  after Enter on 02:', await b.evaluateAll((x) => x.map((e) => e.getAttribute('aria-expanded')).join(' ')), 'focus', await ae(p));
  const r = await p.evaluate(() => { const e = document.activeElement.getBoundingClientRect(); return [Math.round(e.top), Math.round(e.bottom), innerHeight]; }); console.log('  focused trigger rect top/bottom/vh', r);
  await p.keyboard.press('Tab'); console.log('  Tab ->', await ae(p), 'inside open panel:', await p.evaluate(() => !!document.activeElement.closest('.offer__panel:not([hidden])')));
  console.log('  hidden panels with focusables reachable:', await p.$$eval('.offer__panel', (ps) => ps.filter((x) => (x.hidden || x.inert) && x.querySelector('a')).length + ' hidden/inert of ' + ps.length));
  await c.close();
});

await t('offer panels click mode (1440, reduced motion)', async () => {
  const [c, p] = await ctxPage({ reducedMotion: 'reduce' }); await p.goto(BASE + '/what-we-do/'); await p.waitForTimeout(500);
  console.log('  mode:', await p.getAttribute('[data-offer]', 'data-offer-mode'));
  const b = p.locator('.offer__trigger'); await b.nth(2).focus(); await p.keyboard.press('Space'); await p.waitForTimeout(400);
  console.log('  after Space on 03:', await b.evaluateAll((x) => x.map((e) => e.getAttribute('aria-expanded') + '/' + e.getAttribute('aria-disabled')).join(' ')));
  console.log('  heading wrap:', await b.nth(0).evaluate((e) => e.parentElement.tagName));
  await c.close();
});

await t('tabs (/ai/)', async () => {
  const [c, p] = await ctxPage(); await p.goto(BASE + '/ai/');
  const tabs = p.locator('[data-tabs] [role=tab]');
  console.log('  tablist:', await p.$$eval('[data-tabs] [role=tablist]', (x) => x.map((e) => e.getAttribute('aria-label') || e.getAttribute('aria-labelledby')).join()), 'tabs', await tabs.count());
  await tabs.first().focus(); await p.keyboard.press('ArrowRight');
  console.log('  ArrowRight ->', await ae(p), 'selected', await tabs.nth(1).getAttribute('aria-selected'), 'panel labelled', await p.$eval('#' + await tabs.nth(1).getAttribute('aria-controls'), (e) => e.getAttribute('role') + ' ' + e.getAttribute('aria-labelledby') + ' tabindex=' + e.getAttribute('tabindex')));
  await p.keyboard.press('End'); console.log('  End ->', await ae(p));
  await c.close();
});

await t('drawer (390)', async () => {
  const [c, p] = await ctxPage({ viewport: { width: 390, height: 844 } }); await p.goto(BASE + '/');
  await p.focus('.menu-btn'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  console.log('  open:', await p.$eval('#drawer', (d) => d.open), 'focus', await ae(p));
  for (let i = 0; i < 80; i++) await p.keyboard.press('Tab');
  console.log('  after 80 Tabs focus still in drawer:', await p.evaluate(() => !!document.activeElement.closest('#drawer')));
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); console.log('  Esc -> open', await p.$eval('#drawer', (d) => d.open), 'focus', await ae(p));
  console.log('  summaries expanded state:', await p.$$eval('#drawer summary', (s) => s.length + ' summaries (native details)'));
  await c.close();
});

await t('download dialog (/rfp/)', async () => {
  const [c, p] = await ctxPage(); await p.goto(BASE + '/rfp/');
  const g = p.locator('[data-download-gate]').first(); await g.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  console.log('  dialog open:', await p.$eval('#download-dialog', (d) => d.open + ' label=' + (d.getAttribute('aria-labelledby') || d.getAttribute('aria-label'))), 'focus', await ae(p));
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); console.log('  Esc -> focus back:', await ae(p));
  await c.close();
});

await t('hero video (1440, motion on)', async () => {
  const [c, p] = await ctxPage({ reducedMotion: 'no-preference' }); await p.goto(BASE + '/'); await p.waitForTimeout(5000);
  const st = () => p.$eval('[data-hero-video]', (v) => ({ paused: v.paused, loop: v.loop, dur: Math.round(v.duration), muted: v.muted, t: Math.round(v.currentTime) }));
  console.log('  video', JSON.stringify(await st()));
  const btn = p.locator('[data-hero-video-toggle]');
  console.log('  toggle hidden:', await btn.isHidden(), 'label', await btn.getAttribute('aria-label'), 'box', JSON.stringify(await btn.boundingBox()));
  let n = 0; await p.keyboard.press('Tab'); while (n < 40 && !(await p.evaluate(() => document.activeElement.matches('[data-hero-video-toggle]')))) { await p.keyboard.press('Tab'); n++; }
  console.log('  toggle reached by Tab at stop', n + 1, '(of first 40)');
  await p.keyboard.press('Enter'); await p.waitForTimeout(400); console.log('  after Enter', JSON.stringify(await st()), await btn.getAttribute('aria-label'));
  const [c2, p2] = await ctxPage({ reducedMotion: 'reduce' }); await p2.goto(BASE + '/'); await p2.waitForTimeout(4000);
  console.log('  reduced motion: paused', await p2.$eval('[data-hero-video]', (v) => v.paused + ' src=' + !!v.currentSrc + ' poster=' + !!v.poster));
  await c.close(); await c2.close();
});

await t('reduced motion: transitions/animations left', async () => {
  const [c, p] = await ctxPage({ reducedMotion: 'reduce' }); await p.goto(BASE + '/');
  const r = await p.evaluate(() => { let anim = 0, long = []; for (const e of document.querySelectorAll('body *')) { const s = getComputedStyle(e); if (s.animationName !== 'none' && parseFloat(s.animationDuration) > 0.01) { anim++; long.push(e.className.toString().split(' ')[0] + ':' + s.animationName); } } return { anim, long: long.slice(0, 5), scroll: getComputedStyle(document.documentElement).scrollBehavior }; });
  console.log('  ', JSON.stringify(r));
  await c.close();
});

await t('partner sign-in (/partner-access/)', async () => {
  const [c, p] = await ctxPage(); await p.goto(BASE + '/partner-access/');
  console.log('  fields', await p.$$eval('form[data-partner-signin] input:not([type=hidden])', (e) => e.map((x) => `${x.id}:${x.type}:ac=${x.getAttribute('autocomplete')}:label=${x.labels?.length}`).join(' | ')));
  await p.fill('#pa-username', 'audit-partner'); await p.fill('#pa-password', 'wrong-password-x'); await p.click('form[data-partner-signin] button[type=submit]'); await p.waitForTimeout(800);
  console.log('  url', p.url(), 'focus', await ae(p), 'error role', await p.$$eval('.error-summary,[role=alert]', (e) => e.map((x) => x.tagName + ':' + x.getAttribute('role') + ':' + x.getAttribute('tabindex')).join()));
  console.log('  username kept:', await p.$eval('#p-username', (e) => e.value).catch(() => 'n/a'), 'paste blocked?', await p.$eval('#p-password', (e) => !!e.onpaste || e.getAttribute('onpaste')).catch(() => 'n/a'));
  await c.close();
});
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0); process.exit(0);
