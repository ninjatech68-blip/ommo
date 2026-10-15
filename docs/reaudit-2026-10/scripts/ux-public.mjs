// UX/content RE-AUDIT (15 Oct 2026), public site, PRODUCTION build on a private server.
// Usage: node docs/reaudit-2026-10/scripts/ux-public.mjs <baseUrl>
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';

const BASE = process.argv[2] || 'http://127.0.0.1:4396';
const OUT = 'docs/reaudit-2026-10/shots/ux';
mkdirSync(OUT, { recursive: true });
const VIEWPORTS = { d1440: { width: 1440, height: 900 }, l1366: { width: 1366, height: 625 }, m390: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } };
const SHOT_PAGES = ['/', '/what-we-do/', '/what-we-do/campaign-operations/', '/eventops/', '/ai/', '/who-we-serve/', '/who-we-serve/pharmaceuticals/', '/how-we-work/', '/about/', '/case-studies/', '/case-studies/cardiovascular-digital-first-transition/', '/rfp/', '/trust/', '/contact/', '/partner-access/', '/who-we-serve/medtech-diagnostics/'];

// ---- readability -------------------------------------------------------
function syllables(w) {
  w = w.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const m = w.match(/[aeiouy]{1,2}/g);
  return Math.max(1, m ? m.length : 1);
}
function readability(text) {
  const sentences = text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 3);
  const words = sentences.flatMap((s) => s.split(/\s+/).filter((w) => /[a-z]/i.test(w)));
  const syl = words.reduce((n, w) => n + syllables(w), 0);
  const wps = words.length / Math.max(1, sentences.length);
  const spw = syl / Math.max(1, words.length);
  const long = sentences.filter((s) => s.split(/\s+/).length > 25).length;
  return {
    words: words.length, sentences: sentences.length,
    avgSentence: +wps.toFixed(1), fkGrade: +(0.39 * wps + 11.8 * spw - 15.59).toFixed(1),
    flesch: +(206.835 - 1.015 * wps - 84.6 * spw).toFixed(0),
    pctLong: +(100 * long / Math.max(1, sentences.length)).toFixed(0),
    longest: sentences.reduce((a, s) => (s.split(/\s+/).length > a.split(/\s+/).length ? s : a), ''),
  };
}
const JARGON = ['omnichannel', 'orchestration', 'whitespace', 'white space', 'NBRx', 'MLR', 'NPI', 'agentic', 'activation', 'HCP', 'Cortex', 'operating model', 'modular', 'synergy', 'leverage', 'best-in-class', 'end-to-end', 'seamless', 'cutting-edge', 'holistic', 'robust'];

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const results = { base: BASE, pages: {}, viewports: {}, nav: {} };

// sitemap
const sm = await (await fetch(BASE + '/sitemap.xml')).text();
const allPaths = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).concat(['/partner-access/', '/thanks/', '/cookies/']);

// ---- per-page content + structure, desktop --------------------------------
{
  const ctx = await browser.newContext({ viewport: VIEWPORTS.d1440 });
  const page = await ctx.newPage();
  for (const p of allPaths) {
    const r = await page.goto(BASE + p, { waitUntil: 'load' });
    const d = await page.evaluate(() => {
      const main = document.querySelector('main');
      const clone = main.cloneNode(true);
      clone.querySelectorAll('script,style,svg,noscript,[hidden],[aria-hidden="true"]').forEach((n) => n.remove());
      // block-level text so headings/list items form their own "sentences"
      const blocks = [...clone.querySelectorAll('p,li,h1,h2,h3,h4,dd,dt,td,th,figcaption,blockquote')].filter((n) => !n.querySelector('p,li'));
      const proseBlocks = [...clone.querySelectorAll('p,li,blockquote,dd')].filter((n) => !n.querySelector('p,li'));
      const hs = [...main.querySelectorAll('h1,h2,h3')].map((h) => h.tagName + ' ' + h.textContent.trim().replace(/\s+/g, ' ').slice(0, 90));
      const ctas = [...main.querySelectorAll('a.btn,button.btn,a[class*="btn"]')].filter((a) => a.offsetParent).map((a) => a.textContent.trim().replace(/\s+/g, ' '));
      const h1 = document.querySelector('h1');
      const hero = main.firstElementChild;
      const cs = (el) => el ? getComputedStyle(el) : null;
      const firstCta = main.querySelector('a.btn,button.btn');
      const fr = firstCta && firstCta.getBoundingClientRect();
      return {
        title: document.title,
        h1: h1 && h1.textContent.trim().replace(/\s+/g, ' '),
        h1Count: document.querySelectorAll('h1').length,
        h1Font: cs(h1) && cs(h1).fontFamily.split(',')[0], h1Size: cs(h1) && cs(h1).fontSize,
        bodyFont: cs(document.querySelector('main p')) && cs(document.querySelector('main p')).fontFamily.split(',')[0],
        bodySize: cs(document.querySelector('main p')) && cs(document.querySelector('main p')).fontSize,
        heroBg: cs(hero) && cs(hero).backgroundColor, heroImg: cs(hero) && cs(hero).backgroundImage.slice(0, 60),
        headings: hs, ctas,
        firstCtaTop: fr ? Math.round(fr.top + scrollY) : null, firstCtaText: firstCta && firstCta.textContent.trim(),
        prose: proseBlocks.map((n) => n.textContent.trim().replace(/\s+/g, ' ')).filter(Boolean).join('\n'),
        allText: blocks.map((n) => n.textContent.trim().replace(/\s+/g, ' ')).join('\n'),
        docHeight: document.documentElement.scrollHeight,
        breadcrumbs: !!document.querySelector('nav[aria-label*="readcrumb" i]'),
        sections: main.querySelectorAll(':scope > section, :scope > div > section').length,
        images: [...main.querySelectorAll('img')].length,
        type: (() => {
          const fam = {}; const sizes = new Set();
          for (const e of document.querySelectorAll('body *')) {
            if (!e.offsetParent || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
            const st = getComputedStyle(e); sizes.add(st.fontSize);
            if (/^H[1-6]$/.test(e.tagName)) { const k = e.tagName + ' ' + st.fontFamily.split(',')[0].replace(/"/g, ''); fam[k] = (fam[k] || 0) + 1; }
          }
          return { headingFamilies: fam, distinctSizes: sizes.size, sizes: [...sizes].sort((a, b) => parseFloat(a) - parseFloat(b)) };
        })(),
        indegeneInHeader: /Indegene/i.test(document.querySelector('header')?.innerText || ''),
        headerText: (document.querySelector('header .hdr__brand, header a[class*="brand"], header a[class*="logo"]')?.innerText || '').trim().replace(/\s+/g, ' '),
        indegeneLinks: [...document.querySelectorAll('a[href*="indegene.com"]')].length,
        video: [...main.querySelectorAll('video')].map((v) => ({ autoplay: v.autoplay, muted: v.muted, loop: v.loop, controls: v.controls, poster: !!v.poster })),
      };
    });
    const rd = readability(d.prose);
    const lower = d.allText.toLowerCase();
    const jargon = Object.fromEntries(JARGON.map((j) => [j, (lower.match(new RegExp('\\b' + j.toLowerCase().replace(/[-]/g, '[- ]') + '\\b', 'g')) || []).length]).filter(([, n]) => n));
    delete d.prose; delete d.allText;
    results.pages[p] = { status: r.status(), ...d, read: rd, jargon };
    process.stdout.write('.');
  }
  // nav inventory (desktop)
  await page.goto(BASE + '/', { waitUntil: 'load' });
  results.nav.header = await page.evaluate(() => [...document.querySelectorAll('header a, header button')].filter((a) => a.offsetParent).map((a) => a.textContent.trim().replace(/\s+/g, ' ')).filter(Boolean));
  results.nav.footer = await page.evaluate(() => [...document.querySelectorAll('footer a')].map((a) => [a.textContent.trim().replace(/\s+/g, ' '), a.getAttribute('href')]));
  results.nav.megaLinks = await page.evaluate(() => [...document.querySelectorAll('header .mega a, header [class*="mega"] a')].map((a) => [a.textContent.trim().replace(/\s+/g, ' ').slice(0, 60), a.getAttribute('href')]));
  // open mega menu
  const trig = page.locator('header button[aria-expanded]').first();
  if (await trig.count()) {
    await trig.click(); await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/d1440-home-mega-whatwedo.png` });
    const t2 = page.locator('header button[aria-expanded]').nth(1);
    if (await t2.count()) { await t2.click(); await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/d1440-home-mega-whoweserve.png` }); }
    await page.keyboard.press('Escape');
    results.nav.escCloses = await page.evaluate(() => ![...document.querySelectorAll('header button[aria-expanded="true"]')].length);
  }
  await ctx.close();
}

// ---- screenshots + layout checks per viewport -----------------------------
for (const [vk, vp] of Object.entries(VIEWPORTS)) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: vp.deviceScaleFactor || 1 });
  const page = await ctx.newPage();
  results.viewports[vk] = {};
  for (const p of SHOT_PAGES) {
    await page.goto(BASE + p, { waitUntil: 'load' });
    await page.waitForTimeout(700);
    const slug = p === '/' ? 'home' : p.replace(/^\/|\/$/g, '').replace(/\//g, '--');
    // consent banner present on first load?
    const consent = await page.evaluate(() => { const b = document.querySelector('[data-consent], .consent, [class*="consent"]'); if (!b || !b.offsetParent) return null; const r = b.getBoundingClientRect(); return { h: Math.round(r.height), pctViewport: Math.round(100 * r.height / innerHeight) }; });
    await page.screenshot({ path: `${OUT}/${vk}-${slug}-fold.png` });
    const m = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const over = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > vw + 1 && getComputedStyle(e).position !== 'fixed'; }).slice(0, 5).map((e) => e.tagName + '.' + [...e.classList].join('.'));
      const h1 = document.querySelector('h1'); const hr = h1 && h1.getBoundingClientRect();
      const cta = [...document.querySelectorAll('main a.btn, main button.btn')].find((a) => a.offsetParent); const cr = cta && cta.getBoundingClientRect();
      const small = [...document.querySelectorAll('main a, main button, header a, header button, footer a')].filter((a) => a.offsetParent).filter((a) => { const r = a.getBoundingClientRect(); return r.width > 0 && (r.height < 24 || r.width < 24); }).length;
      const smallText = [...document.querySelectorAll('main p, main li, main span')].filter((e) => e.offsetParent && e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 15) && parseFloat(getComputedStyle(e).fontSize) < 14).length;
      const sticky = document.querySelector('[data-sticky-cta]'); const sr = sticky && sticky.offsetParent ? sticky.getBoundingClientRect() : null;
      const hdr = document.querySelector('header'); const hdrH = hdr ? Math.round(hdr.getBoundingClientRect().height) : 0;
      // measure line length (chars) of first body paragraph
      const pp = [...document.querySelectorAll('main p')].find((x) => x.offsetParent && x.textContent.length > 120);
      let cpl = null; if (pp) { const w = pp.getBoundingClientRect().width; const fs = parseFloat(getComputedStyle(pp).fontSize); cpl = Math.round(w / (fs * 0.5)); }
      return { hScroll: document.documentElement.scrollWidth > vw + 1, overflow: over, h1Bottom: hr ? Math.round(hr.bottom) : null, h1Size: h1 && getComputedStyle(h1).fontSize, ctaTop: cr ? Math.round(cr.top) : null, ctaInFold: cr ? cr.bottom <= innerHeight : false, smallTargets: small, smallText, sticky: sr && { top: Math.round(sr.top), h: Math.round(sr.height) }, headerH: hdrH, cpl, docH: document.documentElement.scrollHeight };
    });
    results.viewports[vk][p] = { ...m, consent };
    if (vk !== 'l1366' || ['/', '/what-we-do/', '/how-we-work/', '/case-studies/cardiovascular-digital-first-transition/', '/contact/'].includes(p)) {
      await page.screenshot({ path: `${OUT}/${vk}-${slug}-full.png`, fullPage: true }).catch(() => {});
    }
    process.stdout.write(vk[0]);
  }
  if (vk === 'm390') {
    await page.goto(BASE + '/', { waitUntil: 'load' });
    const btn = page.locator('[data-dialog-open="drawer"]').first();
    if (await btn.count()) {
      await btn.click(); await page.waitForTimeout(500);
      await page.screenshot({ path: `${OUT}/m390-home-drawer.png` });
      results.nav.drawer = await page.evaluate(() => { const d = document.querySelector('[class*="drawer"]'); return d ? { items: [...d.querySelectorAll('a,button,summary')].filter((a) => a.offsetParent).map((a) => a.textContent.trim().replace(/\s+/g, ' ')).slice(0, 40) } : null; });
    }
  }
  await ctx.close();
}

// ---- motion: home hero video + how-we-work drawing + offer panels ----------
{
  const ctx = await browser.newContext({ viewport: VIEWPORTS.d1440 });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  results.motion = {};
  for (const p of ['/', '/what-we-do/', '/how-we-work/']) {
    await page.goto(BASE + p, { waitUntil: 'load' });
    await page.waitForTimeout(800);
    // record frame times while scrolling the page
    await page.evaluate(() => { window.__ft = []; let last = performance.now(); const f = (t) => { window.__ft.push(t - last); last = t; if (window.__ft.length < 2000) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    const slug = p === '/' ? 'home' : p.replace(/^\/|\/$/g, '').replace(/\//g, '--');
    let k = 0;
    for (let y = 0; y < H; y += 120) {
      await page.mouse.wheel(0, 120); await page.waitForTimeout(40);
      if (y % 1200 === 0 && k < 8) { await page.screenshot({ path: `${OUT}/motion-${slug}-${String(k++).padStart(2, '0')}.png` }); }
    }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const ft = await page.evaluate(() => window.__ft.slice(5));
    const sorted = [...ft].sort((a, b) => a - b);
    results.motion[p] = {
      frames: ft.length, p50: +sorted[Math.floor(sorted.length * 0.5)].toFixed(1), p95: +sorted[Math.floor(sorted.length * 0.95)].toFixed(1),
      over50ms: ft.filter((x) => x > 50).length, pctOver33: +(100 * ft.filter((x) => x > 33.4).length / ft.length).toFixed(1),
      note: 'CPU 4x throttle, wheel scroll 120px/40ms, local lab',
      sticky: await page.evaluate(() => [...document.querySelectorAll('[class*="panel"], [class*="draw"], [data-motion], [data-scroll]')].slice(0, 6).map((e) => e.className.toString().slice(0, 60))),
    };
  }
  // reduced motion behaviour
  const rctx = await browser.newContext({ viewport: VIEWPORTS.d1440, reducedMotion: 'reduce' });
  const rp = await rctx.newPage();
  await rp.goto(BASE + '/', { waitUntil: 'load' }); await rp.waitForTimeout(800);
  results.motion.reducedHome = await rp.evaluate(() => [...document.querySelectorAll('video')].map((v) => ({ paused: v.paused, autoplay: v.autoplay, src: (v.currentSrc || '').split('/').pop() })));
  await rp.screenshot({ path: `${OUT}/d1440-home-reduced-motion.png` });
  await rp.goto(BASE + '/how-we-work/', { waitUntil: 'load' }); await rp.waitForTimeout(500);
  await rp.screenshot({ path: `${OUT}/d1440-how-we-work-reduced-motion.png`, fullPage: true });
  await page.goto(BASE + '/', { waitUntil: 'load' }); await page.waitForTimeout(1500);
  results.motion.homeVideo = await page.evaluate(() => [...document.querySelectorAll('video')].map((v) => ({ paused: v.paused, autoplay: v.autoplay, muted: v.muted, loop: v.loop, controls: v.controls, poster: v.poster.split('/').pop(), src: (v.currentSrc || '').split('/').pop(), dur: v.duration, pauseBtn: !!document.querySelector('[data-video-toggle], button[aria-label*="ause" i]') })));
  await rctx.close(); await ctx.close();
}

// ---- forms: contact & rfp validation UX ---------------------------------
{
  const ctx = await browser.newContext({ viewport: VIEWPORTS.d1440 });
  const page = await ctx.newPage();
  results.forms = {};
  for (const p of ['/contact/', '/rfp/']) {
    await page.goto(BASE + p, { waitUntil: 'load' });
    const info = await page.evaluate(() => [...document.querySelectorAll('main form')].map((f) => ({
      id: f.id || f.getAttribute('name') || f.className, action: f.getAttribute('action'),
      fields: [...f.querySelectorAll('input:not([type=hidden]),select,textarea')].filter((i) => i.offsetParent || i.type === 'checkbox').map((i) => ({ name: i.name, type: i.type || i.tagName, required: i.required, label: (i.labels && i.labels[0] && i.labels[0].textContent.trim().replace(/\s+/g, ' ').slice(0, 60)) || i.getAttribute('aria-label'), autocomplete: i.autocomplete })),
      submit: [...f.querySelectorAll('button[type=submit],button:not([type])')].map((b) => b.textContent.trim()),
    })));
    results.forms[p] = info;
    // submit empty
    const sub = page.locator('main form button[type=submit]').first();
    if (await sub.count()) {
      await sub.scrollIntoViewIfNeeded(); await sub.click(); await page.waitForTimeout(600);
      const slug = p.replace(/\//g, '');
      await page.screenshot({ path: `${OUT}/d1440-${slug}-empty-submit.png`, fullPage: false });
      results.forms[p + '#errors'] = await page.evaluate(() => ({ focused: document.activeElement && (document.activeElement.name || document.activeElement.id || document.activeElement.tagName), summary: !!document.querySelector('[role=alert], .error-summary, [class*="error-summary"]'), invalid: document.querySelectorAll('[aria-invalid="true"]').length, msgs: [...document.querySelectorAll('[class*="error"], [role=alert]')].filter((e) => e.offsetParent && e.textContent.trim()).map((e) => e.textContent.trim().slice(0, 80)).slice(0, 8) }));
    }
  }
  await ctx.close();
}

await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(0);
writeFileSync('docs/reaudit-2026-10/scripts/ux-public-results.json', JSON.stringify(results, null, 2));
console.log('\ndone');
