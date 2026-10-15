// QA lead exploratory suite (beyond tests/qa.mjs). Read-only against the site.
//   BROWSER=chrome|msedge  BASE=http://127.0.0.1:4173  FORMS_BASE=http://127.0.0.1:4191  ONLY=a,b
import { chromium } from 'playwright-core';
const BROWSER = process.env.BROWSER || 'chrome';
const BASE = process.env.BASE || 'http://127.0.0.1:4173';
const FORMS_BASE = process.env.FORMS_BASE || 'http://127.0.0.1:4191';
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const exe = BROWSER === 'msedge' ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await chromium.launch({ executablePath: exe, headless: true });
const results = [];
const log = (area, name, ok, detail = '') => { results.push({ area, name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} [${BROWSER}] ${area} :: ${name}${detail ? ' -- ' + detail : ''}`); };
const note = (area, msg) => console.log(`NOTE [${BROWSER}] ${area} :: ${msg}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const want = (n) => !ONLY.length || ONLY.includes(n);
const CONSENTED = { 'ommo-consent': JSON.stringify({ analytics: 'denied', version: '2026-10-v1', at: new Date().toISOString() }) };
async function ctx(opts = {}, storage = CONSENTED) {
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  if (storage) await c.addInitScript((s) => { try { for (const [k, v] of Object.entries(s)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v); } catch (e) {} }, storage);
  return c;
}
function watch(page, bag) {
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bag.push(`console.${m.type()}: ${m.text().slice(0, 200)} @ ${page.url()}`); });
  page.on('pageerror', (e) => bag.push(`pageerror: ${e.message.slice(0, 200)} @ ${page.url()}`));
  page.on('requestfailed', (r) => { const f = r.failure()?.errorText || ''; if (!/ERR_ABORTED/.test(f)) bag.push(`requestfailed: ${r.url()} ${f}`); });
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('/__local/')) bag.push(`HTTP ${r.status()}: ${r.url()} (page ${page.url()})`); });
}
const sm = await (await fetch(BASE + '/sitemap.xml')).text();
const PAGES = [...sm.matchAll(/<loc>https:\/\/ommo\.indegene\.com([^<]*)<\/loc>/g)].map((m) => m[1]).concat(['/insights/', '/cookies/', '/partner-access/', '/thanks/', '/nope-404/']);
const OFFER = ['/what-we-do/campaign-operations/', '/eventops/', '/what-we-do/omnichannel-strategy-orchestration/', '/what-we-do/omnichannel-activation/', '/what-we-do/media-planning-operations/', '/what-we-do/marketing-operations/', '/what-we-do/lifecycle-optimization/', '/what-we-do/ai-search-optimization/'];

// ------------------------------------------------------------ 1. console / CSP / 404 sweep + overflow at 320/390
if (want('sweep')) {
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844, isMobile: true, hasTouch: true }, { width: 320, height: 640, isMobile: true, hasTouch: true }]) {
    const c = await ctx({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch });
    const page = await c.newPage(); const bag = [];
    watch(page, bag);
    const over = [];
    for (const p of PAGES) {
      await page.goto(BASE + p, { waitUntil: 'load' });
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } window.scrollTo(0, 0); });
      await sleep(150);
      const o = await page.evaluate(() => {
        const w = document.documentElement.clientWidth; const sw = document.documentElement.scrollWidth;
        const offenders = sw > w ? [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > w + 1 && r.width > 0 && getComputedStyle(e).position !== 'fixed'; }).slice(0, 3).map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`) : [];
        return { w, sw, offenders };
      });
      if (o.sw > o.w) over.push(`${p} +${o.sw - o.w}px ${o.offenders.join(',')}`);
    }
    const errs = bag.filter((b) => !b.includes('/nope-404/'));
    log('sweep', `${vp.width}px: no console errors/warnings, CSP violations, failed requests or 4xx across ${PAGES.length} pages`, errs.length === 0, [...new Set(errs)].slice(0, 12).join(' | '));
    log('sweep', `${vp.width}px: no horizontal scroll on any page`, over.length === 0, over.slice(0, 8).join(' | '));
    await c.close();
  }
}

// ------------------------------------------------------------ 2. offer panels
async function offerState(page, root = '[data-offer]') {
  return page.$$eval(`${root} .offer__item`, (items) => items.map((it) => {
    const b = it.querySelector('.offer__trigger'); const p = document.getElementById(b.getAttribute('aria-controls'));
    const r = p.getBoundingClientRect();
    return { id: it.id, open: it.classList.contains('is-open'), exp: b.getAttribute('aria-expanded'), hidden: p.hidden, h: Math.round(r.height), w: Math.round(r.width) };
  }));
}
const consistent = (st) => st.filter((x) => x.open).length === 1 && st.every((x) => (x.open ? x.exp === 'true' && !x.hidden && x.h > 0 : x.exp === 'false' && x.hidden));
if (want('offer')) {
  const c = await ctx(); const page = await c.newPage(); const bag = []; watch(page, bag);
  for (const path of ['/what-we-do/', '/']) {
    await page.goto(BASE + path);
    const btns = await page.$$('[data-offer] .offer__trigger');
    // rapid clicking (no waits) across all headers, 25 clicks
    const seq = [1, 2, 3, 0, 3, 3, 1, 1, 2, 0, 2, 3, 1, 0, 0, 2, 3, 1, 2, 3, 0, 1, 2, 3, 2];
    let navAway = '';
    for (const i of seq) { try { await btns[i].click({ delay: 0, noWaitAfter: true, force: true }); } catch (e) { navAway = page.url(); break; } }
    await sleep(800);
    if (navAway || new URL(page.url()).pathname !== path) { log('offer', `${path} rapid clicking on headers never navigates away`, false, `left the page: ${page.url()}`); await page.goto(BASE + path); }
    let st = await offerState(page);
    const hash = new URL(page.url()).hash;
    if (!navAway && new URL(page.url()).pathname === path) log('offer', `${path} rapid clicking (25 clicks) leaves exactly one coherent open panel = last clicked, hash in sync`, consistent(st) && st[2].open && hash === '#' + st[2].id, `${st.map((x) => `${x.id}:${x.open ? 'O' : 'c'}/${x.exp}/${x.hidden ? 'h' : 'v'}/${x.h}`).join(' ')} hash=${hash}`);
    // double click on a closed header (group 2 while 1 is open)
    if (navAway) { await page.goto(BASE + path); }
    { const b0 = (await page.$$('[data-offer] .offer__trigger'))[1]; const bx = await b0.boundingBox(); await page.mouse.dblclick(bx.x + bx.width / 2, bx.y + bx.height / 2); await sleep(900); }
    const stayed = new URL(page.url()).pathname === path;
    log('offer', `${path} double-click on a closed header opens it and stays on the page`, stayed, page.url());
    if (!stayed) await page.goto(BASE + path);
    const btns2 = await page.$$('[data-offer] .offer__trigger');
    // resize across 1024 while group 3 open
    await btns2[3].click(); await sleep(500);
    const sizes = [1280, 1023, 1024, 1025, 900, 390, 1440];
    const bad = [];
    for (const w of sizes) {
      await page.setViewportSize({ width: w, height: 900 }); await sleep(450);
      st = await offerState(page);
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      const vis = await page.$eval('[data-offer] .offer__item.is-open', (it) => { const p = document.getElementById(it.querySelector('.offer__trigger').getAttribute('aria-controls')); const cards = [...p.querySelectorAll('a')]; return cards.filter((a) => { const r = a.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).length + '/' + cards.length; });
      if (!consistent(st) || !st[3].open || ov > 0) bad.push(`${w}: ${st.map((x) => x.open ? 'O' : 'c').join('')} overflow=${ov} cards=${vis}`);
      else note('offer', `${path} @${w}: open=${st.find((x) => x.open).id} panel ${st[3].w}x${st[3].h} cards visible ${vis}`);
    }
    log('offer', `${path} resizing 1280->1023->1024->1025->900->390->1440 with group 4 open keeps it open, coherent, no overflow`, bad.length === 0, bad.join(' | '));
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  // back/forward with hash changes on /what-we-do/
  await page.goto(BASE + '/what-we-do/');
  await page.evaluate(() => { location.hash = '#wwd-growth'; }); await sleep(600);
  await page.evaluate(() => { location.hash = '#wwd-marketing-media'; }); await sleep(600);
  let st = await offerState(page);
  const a = st.find((x) => x.open)?.id;
  await page.goBack(); await sleep(800); st = await offerState(page);
  const b = st.find((x) => x.open)?.id;
  await page.goBack(); await sleep(800); st = await offerState(page);
  const cc = st.find((x) => x.open)?.id; const urlNow = page.url();
  await page.goForward(); await sleep(800); st = await offerState(page);
  const d = st.find((x) => x.open)?.id;
  log('offer', 'Back/forward through pushed hashes opens the matching group', a === 'wwd-marketing-media' && b === 'wwd-growth' && d === 'wwd-growth', `after push: ${a}; back: ${b}; back to ${new URL(urlNow).hash || '(no hash)'}: ${cc}; forward: ${d}`);
  log('offer', 'Back to the hash-less URL restores the default group (01)', cc === 'wwd-operations', `open=${cc}`);
  // click then navigate away then back: restored group
  await page.goto(BASE + '/what-we-do/');
  await page.click('#wwd-growth-btn'); await sleep(400);
  await page.click('a[href="/about/"]').catch(async () => page.goto(BASE + '/about/'));
  await page.waitForLoadState('load'); await page.goBack(); await sleep(900);
  st = await offerState(page);
  log('offer', 'Open group survives leaving the page and pressing Back', st.find((x) => x.open)?.id === 'wwd-growth' && consistent(st), `url=${page.url()} open=${st.find((x) => x.open)?.id}`);
  // deep links: item, panel, button ids, home prefix, spec/arch aliases
  for (const [h, expect] of [['#wwd-growth-panel', 'wwd-growth'], ['#wwd-strategy-activation-btn', 'wwd-strategy-activation'], ['#growth', 'wwd-growth'], ['#offer-growth', 'wwd-growth'], ['#marketing-media', 'wwd-marketing-media']]) {
    const p2 = await c.newPage(); await p2.goto(BASE + '/what-we-do/' + h); await sleep(700);
    const s2 = await offerState(p2);
    const top = await p2.$eval(`#${expect}`, (e) => Math.round(e.getBoundingClientRect().top));
    log('offer', `Deep link /what-we-do/${h} opens ${expect}`, s2.find((x) => x.open)?.id === expect && top < 900, `open=${s2.find((x) => x.open)?.id} top=${top}`);
    await p2.close();
  }
  for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    const p3 = await c.newPage(); await p3.setViewportSize(vp); await p3.goto(BASE + '/#home-growth'); await sleep(900);
    const s3 = await offerState(p3);
    const r = await p3.$eval('#home-growth-btn', (e) => { const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom) }; });
    const hdr = await p3.evaluate(() => { const h = document.querySelector('header'); return h ? Math.round(h.getBoundingClientRect().bottom) : 0; });
    log('offer', `Home deep link /#home-growth at ${vp.width}px opens Growth with its header visible and not under the site header`, s3.find((x) => x.open)?.id === 'home-growth' && r.top >= hdr - 2 && r.bottom <= vp.height, `btn top=${r.top} header bottom=${hdr}`);
    await p3.close();
  }
  // mega menu link to a group while already on /what-we-do/
  await page.goto(BASE + '/what-we-do/'); await page.click('#wwd-operations-btn').catch(() => {});
  const megaLinks = await page.$$eval('#mega-services a[href*="/what-we-do/#"]', (as) => as.map((x) => x.getAttribute('href')));
  note('offer', `mega group links: ${megaLinks.join(', ')}`);
  if (megaLinks.length) {
    await page.click('button[aria-controls="mega-services"]'); await sleep(300);
    await page.click(`#mega-services a[href="${megaLinks[megaLinks.length - 1]}"]`); await sleep(900);
    st = await offerState(page);
    const vis = await page.isVisible('#mega-services');
    log('offer', 'Same-page mega link to a group opens it and closes the mega menu', st.find((x) => x.open)?.id === megaLinks[megaLinks.length - 1].split('#')[1] && !vis, `open=${st.find((x) => x.open)?.id} megaVisible=${vis}`);
  }
  // analytics: offer_panel_open fired once per actual change
  log('offer', 'No console errors during offer panel tests', bag.length === 0, bag.slice(0, 5).join(' | '));
  await c.close();
  // no-JS on several pages at mobile + desktop
  for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    const nj = await browser.newContext({ javaScriptEnabled: false, viewport: vp });
    const p = await nj.newPage();
    for (const path of ['/', '/what-we-do/']) {
      await p.goto(BASE + path);
      const r = await p.$$eval('[data-offer] .offer__item', (items) => items.map((it) => { const pnl = document.getElementById(it.querySelector('.offer__trigger').getAttribute('aria-controls')); const links = [...pnl.querySelectorAll('a')]; return { vis: !pnl.hidden && pnl.getBoundingClientRect().height > 0, links: links.length, visLinks: links.filter((a) => a.getBoundingClientRect().height > 0).length }; }));
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      log('nojs', `${path} @${vp.width} without JS: every group and every card visible, no overflow`, r.every((x) => x.vis && x.visLinks === x.links) && ov <= 0, JSON.stringify(r) + ` overflow=${ov}`);
    }
    // other no-JS behaviours
    await p.goto(BASE + '/');
    const banner = await p.isVisible('[data-consent]');
    const menuBtn = await p.isVisible('[data-dialog-open="drawer"]');
    const skip = await p.$('noscript');
    note('nojs', `@${vp.width}: consent banner visible=${banner}; menu button visible=${menuBtn} (inert without JS); noscript skip link present=${!!skip}`);
    await p.goto(BASE + '/case-studies/');
    const cards = await p.$$eval('[data-results] .case-tile', (x) => x.filter((e) => e.getBoundingClientRect().height > 0).length);
    log('nojs', `@${vp.width} case library shows all cards without JS`, cards === 15, `${cards}`);
    await p.goto(BASE + '/contact/');
    const topicVis = await p.$$eval('input[name="topic"]', (x) => x.length);
    const rememberVis = await p.isVisible('[data-remember]').catch(() => false);
    note('nojs', `contact: ${topicVis} topic radios, remember-me visible=${rememberVis}`);
    await p.goto(BASE + '/rfp/');
    const gates = await p.$$eval('[data-download-gate]', (x) => x.map((b) => `${b.tagName}:${b.getAttribute('href') || ''}:${b.getBoundingClientRect().height > 0}`));
    note('nojs', `rfp download gate triggers without JS: ${gates.join(' ')}`);
    await nj.close();
  }
}

// ------------------------------------------------------------ 3. hero video
if (want('video')) {
  const vidReqs = (bag) => bag.filter((u) => /hero\.[0-9a-f]+\.(webm|mp4)/.test(u));
  {
    const c = await ctx(); const page = await c.newPage(); const reqs = []; const errs = []; watch(page, errs);
    page.on('request', (r) => reqs.push(r.url()));
    await page.goto(BASE + '/'); await sleep(3500);
    const s1 = await page.$eval('[data-hero-video]', (v) => ({ paused: v.paused, t: v.currentTime, ready: v.readyState, src: v.currentSrc.split('/').pop(), btn: !document.querySelector('[data-hero-video-toggle]').hidden }));
    log('video', 'Desktop 1440: video requested after load and plays; toggle shown', vidReqs(reqs).length > 0 && !s1.paused && s1.t > 0 && s1.btn, JSON.stringify(s1));
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2)); await sleep(800);
    const off = await page.$eval('[data-hero-video]', (v) => v.paused);
    await page.evaluate(() => window.scrollTo(0, 0)); await sleep(1000);
    const back = await page.$eval('[data-hero-video]', (v) => v.paused);
    log('video', 'Pauses offscreen and resumes when back in view', off === true && back === false, `offscreen paused=${off}, back paused=${back}`);
    await page.click('[data-hero-video-toggle]'); await sleep(300);
    const p1 = await page.$eval('[data-hero-video]', (v) => v.paused); const lab1 = await page.getAttribute('[data-hero-video-toggle]', 'aria-label');
    await page.evaluate(() => window.scrollTo(0, 3000)); await sleep(500); await page.evaluate(() => window.scrollTo(0, 0)); await sleep(800);
    const p2 = await page.$eval('[data-hero-video]', (v) => v.paused);
    await page.click('[data-hero-video-toggle]'); await sleep(500);
    const p3 = await page.$eval('[data-hero-video]', (v) => v.paused); const lab3 = await page.getAttribute('[data-hero-video-toggle]', 'aria-label');
    log('video', 'Toggle pauses (label "Play"), stays paused after scrolling away/back, resumes on second press', p1 && lab1 === 'Play background video' && p2 && !p3 && lab3 === 'Pause background video', `p1=${p1} ${lab1} | after scroll p2=${p2} | p3=${p3} ${lab3}`);
    // keyboard toggle
    await page.focus('[data-hero-video-toggle]'); await page.keyboard.press('Enter'); await sleep(300);
    const kp = await page.$eval('[data-hero-video]', (v) => v.paused);
    await page.keyboard.press('Space'); await sleep(400);
    const kp2 = await page.$eval('[data-hero-video]', (v) => v.paused);
    log('video', 'Toggle works from keyboard (Enter pauses, Space plays)', kp && !kp2, `${kp} ${kp2}`);
    // resize down to mobile then scroll away/back: must stay paused
    await page.setViewportSize({ width: 390, height: 844 }); await sleep(500);
    const m1 = await page.$eval('[data-hero-video]', (v) => v.paused);
    await page.evaluate(() => window.scrollTo(0, 2500)); await sleep(500); await page.evaluate(() => window.scrollTo(0, 0)); await sleep(1000);
    const m2 = await page.$eval('[data-hero-video]', (v) => ({ paused: v.paused, vis: getComputedStyle(v).display !== 'none' && v.getBoundingClientRect().height > 0 }));
    const btnVis = await page.isVisible('[data-hero-video-toggle]');
    log('video', 'After resizing desktop -> 390px the video stays paused even after scrolling away and back', m1 && m2.paused, `paused at resize=${m1}; after scroll paused=${m2.paused}, video visible=${m2.vis}, toggle visible=${btnVis}`);
    // tab hidden / visible after resize
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(600);
    const m3 = await page.$eval('[data-hero-video]', (v) => v.paused);
    log('video', 'At 390px after resize, a tab visibility change does not restart the video', m3, `paused=${m3}`);
    log('video', 'No console errors on home with video', errs.length === 0, errs.slice(0, 5).join(' | '));
    await c.close();
  }
  for (const [label, opts] of [['mobile 390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['tablet 1023', { viewport: { width: 1023, height: 768 } }], ['reduced motion 1440', { reducedMotion: 'reduce' }]]) {
    const c = await ctx(opts); const page = await c.newPage(); const reqs = [];
    page.on('request', (r) => reqs.push(r.url()));
    await page.goto(BASE + '/'); await sleep(3000);
    const s = await page.$eval('[data-hero-video]', (v) => ({ paused: v.paused, poster: (v.getAttribute('poster') || '').split('/').pop(), btnHidden: document.querySelector('[data-hero-video-toggle]').hidden, sources: v.querySelectorAll('source').length }));
    const vr = vidReqs(reqs); const posterReq = reqs.filter((u) => u.includes('hero-poster')).length;
    const ok = vr.length === 0 && s.paused && s.btnHidden;
    log('video', `${label}: no video request, nothing plays, no toggle`, ok, `videoReqs=${vr.length} posterReqs=${posterReq} ${JSON.stringify(s)}`);
    await c.close();
  }
  // reduced motion switched on mid-play
  {
    const c = await ctx(); const page = await c.newPage();
    await page.goto(BASE + '/'); await sleep(3000);
    await page.emulateMedia({ reducedMotion: 'reduce' }); await sleep(500);
    const p = await page.$eval('[data-hero-video]', (v) => v.paused);
    await page.evaluate(() => window.scrollTo(0, 2000)); await sleep(400); await page.evaluate(() => window.scrollTo(0, 0)); await sleep(800);
    const p2 = await page.$eval('[data-hero-video]', (v) => v.paused);
    log('video', 'Turning on reduced motion mid-play pauses the video and it stays paused', p && p2, `${p} ${p2}`);
    await c.close();
  }
}

// ------------------------------------------------------------ 4. consent
if (want('consent')) {
  const c = await ctx({}, null); const page = await c.newPage(); const ev = []; const third = []; const errs = []; watch(page, errs);
  page.on('request', (r) => { if (r.url().includes('/api/events')) ev.push((r.postDataBuffer() || Buffer.from('')).toString()); if (!r.url().startsWith(BASE) && !r.url().startsWith('data:')) third.push(r.url()); });
  await page.goto(BASE + '/');
  const shown = await page.isVisible('[data-consent]');
  // interact: offer panels, scroll, nav to another page, click CTAs
  await page.click('#home-growth-btn'); await page.mouse.wheel(0, 4000); await sleep(500);
  await page.goto(BASE + '/what-we-do/'); await page.click('#wwd-growth-btn'); await sleep(500);
  const cookies = await c.cookies(); const ls = await page.evaluate(() => Object.keys(localStorage));
  log('consent', 'Banner on first visit; no /api/events, no third-party requests, no cookies before a choice (2 pages, clicks, scroll)', shown && ev.length === 0 && third.length === 0 && cookies.length === 0, `events=${ev.length} third=${third.length} cookies=${cookies.length} localStorage=${ls.join(',')}`);
  // banner overlaps sticky CTA / focus order on mobile later. Reject:
  await page.click('[data-consent-choice="denied"]'); await sleep(500);
  await page.goto(BASE + '/'); await page.click('#home-strategy-activation-btn'); await page.mouse.wheel(0, 5000); await sleep(800);
  const hiddenAfter = !(await page.isVisible('[data-consent]'));
  log('consent', 'Reject: banner stays closed on next page and no events are sent', ev.length === 0 && hiddenAfter, `events=${ev.length}`);
  // reopen from footer
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await sleep(300);
  await page.click('footer [data-consent-open]');
  const reopened = await page.isVisible('[data-consent]');
  const focus = await page.evaluate(() => document.activeElement?.getAttribute('data-consent-choice'));
  await page.click('[data-consent-choice="granted"]'); await sleep(800);
  const afterFocus = await page.evaluate(() => document.activeElement?.matches('[data-consent-open]'));
  const n1 = ev.length;
  await page.goto(BASE + '/what-we-do/'); await page.click('#wwd-marketing-media-btn'); await sleep(1200);
  const bodies = ev.join('\n');
  log('consent', 'Re-open from footer, focus moves into banner, accept returns focus to the footer button, events then flow', reopened && focus && afterFocus && n1 > 0 && /offer_panel_open/.test(bodies) && /page_view/.test(bodies), `focus=${focus} returnFocus=${afterFocus} events=${ev.length}`);
  // privacy of events: no query strings
  await page.goto(BASE + '/contact/?topic=media-planning-operations&email=jane@pharma.com#x'); await sleep(800);
  const leak = ev.some((b) => /jane@pharma|email=|\?topic/.test(b));
  log('consent', 'Analytics payloads never carry the query string (email in URL)', !leak, leak ? ev.filter((b) => /jane@|email=|\?topic/.test(b))[0].slice(0, 200) : '');
  // queue then reject: queued events dropped
  const c2 = await ctx({}, null); const p2 = await c2.newPage(); const ev2 = [];
  p2.on('request', (r) => { if (r.url().includes('/api/events')) ev2.push((r.postDataBuffer() || Buffer.from('')).toString()); });
  await p2.goto(BASE + '/'); await p2.click('#home-growth-btn'); await p2.click('[data-consent-choice="denied"]'); await sleep(500);
  await p2.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p2.click('footer [data-consent-open]'); await p2.click('[data-consent-choice="denied"]'); await sleep(400);
  log('consent', 'Events queued before rejecting are discarded, never sent', ev2.length === 0, `${ev2.length}`);
  // accept on page 1: queued pre-consent events sent once
  const c3 = await ctx({}, null); const p3 = await c3.newPage(); const ev3 = [];
  p3.on('request', (r) => { if (r.url().includes('/api/events')) ev3.push((r.postDataBuffer() || Buffer.from('')).toString()); });
  await p3.goto(BASE + '/'); await p3.click('#home-growth-btn'); await p3.click('[data-consent-choice="granted"]'); await sleep(800);
  const all3 = ev3.join('\n');
  log('consent', 'Accept sends the queued page_view and offer_panel_open once', (all3.match(/"page_view"/g) || []).length === 1 && /offer_panel_open/.test(all3), all3.slice(0, 200));
  // Mobile 320: banner does not hide the sticky CTA / page content permanently, buttons reachable
  const c4 = await ctx({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true }, null); const p4 = await c4.newPage();
  await p4.goto(BASE + '/what-we-do/campaign-operations/');
  const bb = await p4.$eval('[data-consent]', (e) => { const r = e.getBoundingClientRect(); return { h: Math.round(r.height), top: Math.round(r.top) }; });
  const btnsIn = await p4.$$eval('[data-consent-choice]', (bs) => bs.every((b) => { const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0 && r.width >= 44 - 0.5 && r.height >= 24; }));
  log('consent', '320x568: banner buttons fully on screen and banner leaves at least half the screen for content', btnsIn && bb.h <= 568 / 2, `banner height=${bb.h}px of 568 (top ${bb.top})`);
  await p4.evaluate(() => window.scrollTo(0, 1200)); await sleep(500);
  const both = await p4.evaluate(() => { const s = document.querySelector('[data-sticky-cta]'); const b = document.querySelector('[data-consent]'); const rs = s.getBoundingClientRect(), rb = b.getBoundingClientRect(); return { sticky: s.classList.contains('is-visible'), overlap: rs.top < rb.bottom && rs.bottom > rb.top && getComputedStyle(s).visibility !== 'hidden' && s.classList.contains('is-visible') && rs.top < innerHeight, sTop: Math.round(rs.top), bTop: Math.round(rb.top) }; });
  note('consent', `320px banner + sticky CTA: ${JSON.stringify(both)}`);
  log('consent', '320px: consent banner and sticky CTA do not overlap', !both.overlap, JSON.stringify(both));
  log('consent', 'No console errors in consent flows', errs.length === 0, errs.slice(0, 5).join(' | '));
  await c.close(); await c2.close(); await c3.close(); await c4.close();
}

// ------------------------------------------------------------ 5. mobile drawer + sticky CTA
if (want('mobile')) {
  for (const w of [390, 320]) {
    const c = await ctx({ viewport: { width: w, height: w === 320 ? 568 : 844 }, isMobile: true, hasTouch: true }); const page = await c.newPage(); const errs = []; watch(page, errs);
    const bad = [];
    for (const href of [...OFFER, '/what-we-do/', '/ai/', '/who-we-serve/animal-health/', '/rfp/']) {
      await page.goto(BASE + '/case-studies/');
      await page.tap('[data-dialog-open="drawer"]'); await sleep(250);
      if (!(await page.isVisible(`#drawer a[href="${href}"]`))) {
        const det = await page.$(`#drawer details:has(a[href="${href}"]) summary`);
        if (det) { await det.tap(); await sleep(250); }
      }
      const link = page.locator(`#drawer a[href="${href}"]`).first();
      const box = await link.boundingBox();
      if (!box) { bad.push(`${href}: link not visible`); continue; }
      const inView = box.y >= 0 && box.y + box.height <= (w === 320 ? 568 : 844);
      await link.tap();
      await page.waitForURL(BASE + href, { timeout: 5000 }).catch(() => bad.push(`${href}: did not navigate (${page.url()})`));
      const drawerOpen = await page.$eval('#drawer', (d) => d.open);
      if (drawerOpen) bad.push(`${href}: drawer still open`);
      if (!inView) note('mobile', `${w}px ${href}: link was below the fold in the drawer (scrolled into view by tap)`);
    }
    log('mobile', `${w}px drawer reaches every offering, AI, a segment and RFP; drawer closes on navigation`, bad.length === 0, bad.join(' | '));
    // drawer: body scroll lock + Escape + focus return + overflow inside drawer
    await page.goto(BASE + '/');
    await page.tap('[data-dialog-open="drawer"]'); await sleep(200);
    await page.tap('#drawer details summary'); await sleep(200);
    const dOv = await page.$eval('#drawer', (d) => ({ sw: d.scrollWidth, cw: d.clientWidth, sh: d.scrollHeight, ch: d.clientHeight, foot: (() => { const f = d.querySelector('.drawer__foot'); const r = f.getBoundingClientRect(); return Math.round(r.bottom); })() }));
    await page.keyboard.press('Escape'); await sleep(200);
    const closed = !(await page.$eval('#drawer', (d) => d.open)); const fb = await page.evaluate(() => document.activeElement?.getAttribute('data-dialog-open'));
    log('mobile', `${w}px drawer: no horizontal overflow inside, CTA in view, Escape closes, focus returns to menu button`, dOv.sw <= dOv.cw && dOv.foot <= (w === 320 ? 568 : 844) && closed && fb === 'drawer', JSON.stringify(dOv) + ` focus=${fb}`);
    // sticky CTA on every offering page
    const sbad = [];
    for (const p of [...OFFER, '/', '/what-we-do/', '/case-studies/urology-whitespace-primary-care/', '/contact/', '/rfp/']) {
      await page.goto(BASE + p);
      const v0 = await page.$eval('[data-sticky-cta]', (s) => s.classList.contains('is-visible')).catch(() => null);
      if (v0 === null) { sbad.push(`${p}: no sticky CTA`); continue; }
      await page.evaluate(() => window.scrollTo(0, 1400)); await sleep(500);
      const s = await page.$eval('[data-sticky-cta]', (s) => { const r = s.getBoundingClientRect(); const a = s.querySelector('a'); return { vis: s.classList.contains('is-visible') && r.top < innerHeight && r.height > 0, href: a?.getAttribute('href'), bottom: Math.round(r.bottom), ih: innerHeight }; });
      // bottom of page: last footer link not hidden under the sticky bar
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await sleep(400);
      const cover = await page.evaluate(() => { const s = document.querySelector('[data-sticky-cta]'); const rs = s.getBoundingClientRect(); const links = [...document.querySelectorAll('footer a, footer button')]; const last = links[links.length - 1]; const r = last.getBoundingClientRect(); return s.classList.contains('is-visible') && r.bottom > rs.top && rs.top < innerHeight ? `${last.textContent.trim()} covered (link bottom ${Math.round(r.bottom)} > bar top ${Math.round(rs.top)})` : ''; });
      if (v0) sbad.push(`${p}: sticky visible at top (before hero CTAs leave)`);
      if (!s.vis && !['/contact/'].includes(p)) sbad.push(`${p}: sticky not shown after scroll`);
      if (cover) sbad.push(`${p}: ${cover}`);
      if (s.vis) note('mobile', `${w}px ${p}: sticky -> ${s.href}`);
    }
    log('mobile', `${w}px sticky CTA hidden at top, shown after scrolling, never covers the last footer link`, sbad.length === 0, sbad.join(' | '));
    log('mobile', `${w}px no console errors`, errs.length === 0, errs.slice(0, 5).join(' | '));
    await c.close();
  }
}

// ------------------------------------------------------------ 6. forms (isolated server FORMS_BASE with high rate limit)
async function inbox(base) { const t = await (await fetch(base + '/__local/leads')).text(); return [...t.matchAll(/<tr><td>(IND-[^<]+)[\s\S]*?<\/td><td>[^<]*<\/td><td>([^<]*)<\/td><td>([^<]*)(<br>\+ nurture[^<]*)?<\/td>[\s\S]*?<pre>([\s\S]*?)<\/pre>/g)].map((m) => ({ ref: m[1], form: m[2], route: m[3], nurture: !!m[4], data: m[5].replace(/&quot;/g, '"').replace(/&amp;/g, '&') })); }
async function fillExpert(page, email = 'qa.lead@examplepharma.com') {
  await page.fill('#expert-fullName', 'Quinn Lead'); await page.fill('#expert-email', email); await page.fill('#expert-company', 'Example Pharma');
  await page.selectOption('#expert-role', 'director'); await page.check('#expert-privacy');
}
if (want('forms')) {
  const FB = FORMS_BASE;
  const c = await ctx(); const page = await c.newPage(); const errs = []; watch(page, errs);
  await page.goto(FB + '/contact/');
  const topics = await page.$$eval('input[name="topic"]', (x) => x.map((i) => i.value));
  const fails = [];
  for (const t of topics) {
    await page.goto(FB + `/contact/?topic=${t}&src=qa-${t}`);
    const checked = await page.$eval(`input[name="topic"][value="${t}"]`, (i) => i.checked);
    if (!checked) fails.push(`${t}: not preselected`);
    await fillExpert(page);
    await sleep(2600); // past the too-fast threshold
    await page.click('form[data-lead-form="expert"] button[type="submit"]');
    const ok = await page.waitForSelector('form[data-lead-form="expert"] .form__success:not([hidden])', { timeout: 6000 }).then(() => true).catch(() => false);
    const ref = ok ? await page.textContent('form[data-lead-form="expert"] [data-ref]') : null;
    const lead = (await inbox(FB)).find((l) => l.ref === ref);
    const expect = `practice:${t === 'other' ? 'other' : t}`;
    if (!ok || !lead || lead.route !== expect) fails.push(`${t}: ok=${ok} route=${lead?.route} (want ${expect})`);
    else if (!lead.data.includes(`qa-${t}`)) fails.push(`${t}: src not carried`);
  }
  log('forms', `Contact: each of ${topics.length} topics prefilled from ?topic= and routed to practice:<topic> with src carried`, fails.length === 0, fails.join(' | '));
  // legacy topics via UI
  const lf = [];
  for (const [old, now] of Object.entries({ 'audience-journey-strategy': 'omnichannel-strategy-orchestration', 'measurement-analytics': 'omnichannel-strategy-orchestration', 'content-mlr-operations': 'campaign-operations', 'field-virtual-engagement': 'omnichannel-activation', 'platform-integration-automation': 'marketing-operations' })) {
    await page.goto(FB + `/contact/?topic=${old}`);
    const sel = await page.$eval('input[name="topic"]:checked', (i) => i.value).catch(() => null);
    if (sel !== now) lf.push(`${old}: preselected ${sel}`);
  }
  // legacy via redirect chain: retired page CTA? old URL with ?topic carried to offering page; does offering page CTA keep it? N/A
  await page.goto(FB + '/contact/?topic=bogus-value');
  const none = await page.$$eval('input[name="topic"]:checked', (x) => x.length);
  log('forms', 'Contact: 5 legacy ?topic= values preselect the new offering; unknown value selects nothing', lf.length === 0 && none === 0, lf.join(' | ') + ` bogus checked=${none}`);
  // validation edge cases client-side
  await page.goto(FB + '/contact/');
  await page.click('form[data-lead-form="expert"] button[type="submit"]'); await sleep(300);
  const sumItems = await page.$$eval('form[data-lead-form="expert"] .form__summary li', (x) => x.map((l) => l.textContent));
  log('forms', 'Contact empty submit: summary lists topic, name, email, company, role, privacy', sumItems.length >= 6 && sumItems.some((s) => /topic/i.test(s)), sumItems.join(' / '));
  // summary link focuses topic radio
  await page.click('form[data-lead-form="expert"] .form__summary li a'); await sleep(200);
  const f1 = await page.evaluate(() => document.activeElement?.name);
  log('forms', 'Error summary first link moves focus to the field', !!f1, `focused name=${f1}`);
  // whitespace-only name, email edge cases
  await page.fill('#expert-fullName', '   '); await page.fill('#expert-email', 'a@b.c'); await page.fill('#expert-company', 'X'); await page.press('#expert-company', 'Tab'); await sleep(200);
  const errsTxt = await page.$$eval('form[data-lead-form="expert"] .field__error', (x) => x.map((e) => e.textContent).filter(Boolean));
  note('forms', `client errors for name="   ", email="a@b.c", company="X": ${errsTxt.join(' / ')}`);
  // submit spaces-only name: client may pass (minlength counts spaces) -> server must reject cleanly
  await page.goto(FB + '/contact/');
  await page.check('input[name="topic"][value="campaign-operations"]', { force: true });
  await fillExpert(page); await page.fill('#expert-fullName', '    '); await sleep(2600);
  await page.click('form[data-lead-form="expert"] button[type="submit"]'); await sleep(1200);
  const st = await page.evaluate(() => ({ sent: document.querySelector('form[data-lead-form="expert"]').classList.contains('is-sent'), nameErr: document.getElementById('expert-fullName-err')?.textContent, summary: [...document.querySelectorAll('form[data-lead-form="expert"] .form__summary li')].map((l) => l.textContent).join('/') }));
  log('forms', 'Spaces-only name is rejected with a field message (client or server)', !st.sent && !!st.nameErr, JSON.stringify(st));
  // message length counter / long message
  // RFP with new scopes: all 9 checked, plus legacy alias over API
  await page.goto(FB + '/rfp/');
  const scopes = await page.$$eval('input[name="scope"]', (x) => x.map((i) => i.value));
  for (const id of ['#rfp-fullName', '#rfp-email', '#rfp-company']) if (await page.isVisible(id)) await page.fill(id, id.includes('email') ? 'rfp.qa@examplepharma.com' : id.includes('company') ? 'Example Pharma' : 'Rae Fp');
  if (await page.isVisible('#rfp-role')) await page.selectOption('#rfp-role', 'procurement');
  await page.selectOption('#rfp-rfpStage', 'rfp-issued'); await page.selectOption('#rfp-timeline', '1-3');
  for (const s of scopes) await page.check(`input[name="scope"][value="${s}"]`);
  await page.fill('#rfp-phone', '+1 (555) 010-0000'); await page.check('#rfp-privacy'); await sleep(2600);
  await page.click('form[data-lead-form="rfp"] button[type="submit"]');
  const rok = await page.waitForSelector('form[data-lead-form="rfp"] .form__success:not([hidden])', { timeout: 6000 }).then(() => true).catch(() => false);
  const rref = rok ? await page.textContent('form[data-lead-form="rfp"] [data-ref]') : null;
  const rlead = (await inbox(FB)).find((l) => l.ref === rref);
  log('forms', `RFP with all ${scopes.length} new scopes -> rfp-desk with every scope stored`, rok && rlead?.route === 'rfp-desk' && scopes.every((s) => rlead.data.includes(`"${s}"`)), `${rlead?.route} scopes=${scopes.join(',')}`);
  // phone validation
  await page.goto(FB + '/rfp/'); await page.fill('#rfp-phone', 'call me'); await page.press('#rfp-phone', 'Tab'); await sleep(200);
  const pe = await page.textContent('#rfp-phone-err');
  log('forms', 'RFP phone "call me" gets a clear inline error', /phone/i.test(pe || ''), pe);
  // download gate: opt-in vs opt-out
  const dl = [];
  for (const optIn of [false, true]) {
    const cc = await ctx(); const p = await cc.newPage(); const dlErr = []; watch(p, dlErr);
    await p.goto(FB + '/rfp/');
    const gate = await p.$('[data-download-gate]');
    if (!gate) { dl.push('no gate on /rfp/'); await cc.close(); break; }
    const asset = await gate.getAttribute('data-download-gate');
    await gate.click(); await sleep(300);
    await p.fill('#dl-email', `dl.${optIn ? 'in' : 'out'}@examplepharma.com`); await p.check('#dl-privacy');
    if (optIn) await p.check('#dl-marketing');
    await sleep(2600);
    await p.click('#download-dialog button[type="submit"]');
    const ready = await p.waitForSelector('#download-dialog .download-ready:not([hidden])', { timeout: 6000 }).then(() => true).catch(() => false);
    const href = ready ? await p.getAttribute('#download-dialog [data-download-link]', 'href') : '';
    const lead = (await inbox(FB))[0];
    const r = href ? await p.request.get(FB + href.replace(/^https?:\/\/[^/]+/, '')) : null;
    dl.push(`${optIn ? 'opt-in' : 'opt-out'}: ready=${ready} route=${lead?.route} nurture=${lead?.nurture} pdf=${r?.status()} ${r?.headers()['content-type']}`);
    if (!(ready && lead?.route === `download:${asset}` && lead.nurture === optIn && r?.status() === 200)) dl.push('  ^ FAIL');
    // reopen dialog: is it reset?
    await p.keyboard.press('Escape'); await sleep(200);
    await gate.click(); await sleep(300);
    const reset = await p.evaluate(() => ({ emailVal: document.getElementById('dl-email').value, mk: document.getElementById('dl-marketing').checked, privacy: document.getElementById('dl-privacy').checked, formSent: document.querySelector('#download-dialog form').classList.contains('is-sent'), btnDisabled: document.querySelector('#download-dialog button[type="submit"]').disabled }));
    note('forms', `download dialog reopened after ${optIn ? 'opt-in' : 'opt-out'}: ${JSON.stringify(reset)}`);
    if (optIn && reset.mk) dl.push('marketing opt-in remains pre-ticked when the dialog is reopened (consent should not be pre-ticked)');
    if (dlErr.length) dl.push('console: ' + dlErr.slice(0, 3).join(' | '));
    await cc.close();
  }
  log('forms', 'Download gate: opt-out -> no nurture; opt-in -> nurture; both get a working signed PDF', !dl.some((x) => /FAIL|no gate|pre-ticked|console/.test(x)), dl.join(' | '));
  // mobile 390/320 contact form
  for (const w of [390, 320]) {
    const cm = await ctx({ viewport: { width: w, height: 700 }, isMobile: true, hasTouch: true }); const pm = await cm.newPage();
    await pm.goto(FB + '/contact/?topic=lifecycle-optimization');
    const ov = await pm.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const small = await pm.$$eval('form[data-lead-form="expert"] input:not([type=hidden]), form[data-lead-form="expert"] select, form[data-lead-form="expert"] button, form[data-lead-form="expert"] label.pill, form[data-lead-form="expert"] .pill', (x) => x.map((e) => { const t = e.type === 'radio' || e.type === 'checkbox' ? (e.closest('label') || e) : e; const r = t.getBoundingClientRect(); return { n: e.name || e.className, w: Math.round(r.width), h: Math.round(r.height) }; }).filter((r) => r.w > 0 && (r.h < 24 || r.w < 24)));
    const fs = await pm.$$eval('form[data-lead-form="expert"] input:not([type=hidden]):not([type=radio]):not([type=checkbox]), form[data-lead-form="expert"] select, form[data-lead-form="expert"] textarea', (x) => x.map((e) => parseFloat(getComputedStyle(e).fontSize)).filter((s) => s < 16));
    await fillExpert(pm); await sleep(2600);
    await pm.tap('form[data-lead-form="expert"] button[type="submit"]');
    const ok = await pm.waitForSelector('form[data-lead-form="expert"] .form__success:not([hidden])', { timeout: 6000 }).then(() => true).catch(() => false);
    const sv = ok ? await pm.$eval('form[data-lead-form="expert"] .form__success', (e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; }) : false;
    log('forms', `${w}px contact: no overflow, inputs >=16px (no iOS zoom), targets >=24px, submits and success is in view`, ov <= 0 && fs.length === 0 && small.length === 0 && ok && sv, `overflow=${ov} smallFont=${fs.length} smallTargets=${JSON.stringify(small.slice(0, 4))} ok=${ok} successInView=${sv}`);
    await cm.close();
  }
  // double submit protection
  await page.goto(FB + '/contact/?topic=ai-cortex'); await fillExpert(page); await sleep(2600);
  const before = (await inbox(FB)).length;
  await page.evaluate(() => { const b = document.querySelector('form[data-lead-form="expert"] button[type="submit"]'); b.click(); b.click(); b.click(); });
  await sleep(2500);
  const after = (await inbox(FB)).length;
  log('forms', 'Triple-click on submit creates exactly one lead', after - before === 1, `${after - before} leads`);
  // server error path: offline
  await page.goto(FB + '/contact/?topic=ai-cortex'); await fillExpert(page); await sleep(2600);
  await c.setOffline(true);
  await page.click('form[data-lead-form="expert"] button[type="submit"]'); await sleep(1500);
  const offMsg = await page.textContent('form[data-lead-form="expert"] .form__status');
  const kept = await page.inputValue('#expert-email');
  await c.setOffline(false);
  log('forms', 'Offline submit shows a recoverable error and keeps answers', /could not send/i.test(offMsg) && kept.length > 0, offMsg.trim().slice(0, 80));
  log('forms', 'No console errors in form flows', errs.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch|net::/.test(e)).length === 0, errs.slice(0, 5).join(' | '));
  await c.close();
}

// ------------------------------------------------------------ 7. live smoke (real server, LOCAL_INBOX) - one contact lead + one RFP
if (want('live')) {
  const c = await ctx(); const page = await c.newPage();
  await page.goto(BASE + '/what-we-do/media-planning-operations/');
  await page.click('main a[href^="/contact/?topic=media-planning-operations"]');
  await page.waitForURL(/contact/);
  await fillExpert(page, `live.${BROWSER}@examplepharma.com`); await sleep(2600);
  await page.click('form[data-lead-form="expert"] button[type="submit"]');
  const ok = await page.waitForSelector('form[data-lead-form="expert"] .form__success:not([hidden])', { timeout: 6000 }).then(() => true).catch(() => false);
  const ref = ok ? await page.textContent('form[data-lead-form="expert"] [data-ref]') : '';
  const lead = (await inbox(BASE)).find((l) => l.ref === ref);
  log('live', 'Live server: offering CTA -> contact -> lead in /__local/leads routed practice:media-planning-operations with src', ok && lead?.route === 'practice:media-planning-operations' && /media-planning-operations/.test(lead.data), `${ref} ${lead?.route}`);
  await c.close();
}

// ------------------------------------------------------------ 8. misc exploratory
if (want('misc')) {
  const c = await ctx(); const page = await c.newPage(); const errs = []; watch(page, errs);
  // 404 page usefulness
  await page.goto(BASE + '/what-we-do/content-mlr-operation/');
  const links404 = await page.$$eval('main a', (x) => x.map((a) => a.getAttribute('href')));
  note('misc', `404 page main links: ${links404.join(', ')}`);
  log('misc', '404 page offers a route to /what-we-do/ and /contact/', links404.includes('/what-we-do/') && links404.some((h) => h.startsWith('/contact/')), links404.join(','));
  // mega menu hover in Edge/Chrome: each offering link
  await page.goto(BASE + '/');
  await page.hover('button[aria-controls="mega-services"]'); await sleep(400);
  const megaVis = await page.isVisible('#mega-services');
  const megaLinks = await page.$$eval('#mega-services a', (x) => x.map((a) => a.getAttribute('href')));
  log('misc', 'Mega menu opens on hover and lists all 8 offerings', megaVis && OFFER.every((o) => megaLinks.includes(o)), `${megaLinks.length} links`);
  // case filter with legacy service + back button
  await page.goto(BASE + '/case-studies/?service=content-mlr-operations');
  const cnt = await page.textContent('[data-results-count]'); const url = page.url();
  log('misc', 'Legacy ?service=content-mlr-operations maps to Campaign Operations and the URL is rewritten to the new value', /service=campaign-operations/.test(url), `${cnt.trim()} | ${url}`);
  await page.goto(BASE + '/case-studies/?service=does-not-exist');
  const cnt2 = await page.textContent('[data-results-count]'); const url2 = page.url();
  log('misc', 'Unknown ?service= value falls back to all cases (no empty state)', /all 15/.test(cnt2), `${cnt2.trim()} | ${url2}`);
  // offering pages: Indegene's view external links open with rel noopener
  const ext = [];
  for (const p of OFFER) {
    await page.goto(BASE + p);
    const r = await page.$$eval('a[href^="http"]', (x) => x.filter((a) => !a.href.includes('127.0.0.1')).map((a) => ({ h: a.href, t: a.target, rel: a.rel })));
    for (const x of r) if (x.t === '_blank' && !/noopener/.test(x.rel)) ext.push(`${p} ${x.h}`);
  }
  log('misc', 'External links opening a new tab have rel=noopener', ext.length === 0, ext.slice(0, 5).join(' | '));
  // focus visible on offer trigger
  await page.goto(BASE + '/what-we-do/');
  await page.focus('#wwd-growth-btn'); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
  const ring = await page.$eval('#wwd-growth-btn', (b) => { const s = getComputedStyle(b); return `${s.outlineStyle} ${s.outlineWidth}`; });
  note('misc', `offer trigger focus outline: ${ring}`);
  // print stylesheet? title/descriptions unique
  const titles = {};
  for (const p of PAGES.filter((x) => x !== '/nope-404/')) { await page.goto(BASE + p); const t = await page.title(); const d = await page.$eval('meta[name=description]', (m) => m.content).catch(() => ''); const can = await page.$eval('link[rel=canonical]', (m) => m.href).catch(() => ''); (titles[t] ||= []).push(p); if (!d) errs.push(`no meta description ${p}`); if (!can && !['/thanks/'].includes(p)) note('misc', `no canonical on ${p}`); }
  const dup = Object.entries(titles).filter(([, v]) => v.length > 1);
  log('misc', 'Every page has a unique <title>', dup.length === 0, dup.map(([t, v]) => `"${t}": ${v.join(',')}`).join(' | '));
  log('misc', 'No console errors / missing descriptions in misc', errs.length === 0, errs.slice(0, 6).join(' | '));
  await c.close();
}

await browser.close();
const fails = results.filter((r) => !r.ok);
console.log(`\n${BROWSER}: ${results.length - fails.length}/${results.length} passed`);
