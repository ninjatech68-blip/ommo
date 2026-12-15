// End-to-end QA: crawl, accessibility, layout and functional journeys in real
// Chrome and Edge. Spawns its own isolated server (port 4174, data in
// local-data/qa) so it never touches the dev server's data.
//   node tests/qa.mjs            -> tests dist/, writes reports/QA-REPORT.md (git-ignored) and qa-artifacts/
// Test another build (for example an isolated squad build) without touching dist/ or reports/:
//   QA_SITE_DIR=.out-plat QA_PORT=4186 node tests/qa.mjs
//   -> serves .out-plat/, keeps lead/event data in qa-artifacts/data and writes qa-artifacts/QA-REPORT.md.
//   Only qa-artifacts/ (or QA_ARTIFACTS_DIR) is cleared in this mode.
import { startServer as serve, solvePow } from './helpers/serve.mjs';
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright-core';
import { openDb } from '../server/db.mjs';
import { run as adminCli } from '../server/admin-cli.mjs';
import { TERMINOLOGY } from '../src/lib/seo.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = (process.env.QA_SITE_DIR || 'dist').replace(/[^a-z0-9._-]/gi, '');
const ISOLATED = SITE_DIR !== 'dist';
const PORT = Number(process.env.QA_PORT) || 4174;
let BASE = `http://127.0.0.1:${PORT}`;   // set to the port the server really got (see startServer)
// QA_ARTIFACTS_DIR: a separate artifacts folder (CI uses one per run, so a QA run elsewhere on the machine
// cannot hold or clear it: re-audit 07 test isolation). Default qa-artifacts/.
const ART = process.env.QA_ARTIFACTS_DIR ? resolve(ROOT, process.env.QA_ARTIFACTS_DIR) : join(ROOT, 'qa-artifacts');
const DATA = ISOLATED ? join(ART, 'data') : join(ROOT, 'local-data', 'qa');
const REPORT = ISOLATED ? join(ART, 'QA-REPORT.md') : join(ROOT, 'reports', 'QA-REPORT.md');   // generated: never into docs/
const content = (name) => JSON.parse(readFileSync(join(ROOT, 'content', `${name}.json`), 'utf8'));
// Repositioning (8 Oct 2026): retired service slugs and where their URLs now go.
const REDIRECTS = content('redirects').map;
const RETIRED = ['audience-journey-strategy', 'measurement-analytics', 'content-mlr-operations', 'field-virtual-engagement', 'platform-integration-automation'];
const OFFER = content('offer');
const OFFERINGS = OFFER.groups.flatMap((g) => g.items.filter((it) => !it.kind));
const CASES = content('case-studies');
// Case library build (8 Oct 2026): retired cases and where their URLs go (docs/case-library/CASE-LIBRARY-REVIEW.md §2b).
const RETIRED_CASES = {
  'cardiovascular-loe-digital-rep-equivalence': '/case-studies/cardiovascular-digital-first-transition/',
  'ophthalmology-co-promotion': '/case-studies/npi-level-media-eye-care-launch/',
  'oncology-dormant-writer-reactivation': '/case-studies/metastatic-breast-cancer-reactivation/',
  'specialty-diagnostic-lead-generation': '/case-studies/hcp-consents-paid-social/',
};
// Client and brand names from the "client (internal)" lines in docs/case-library/assessments, plus details
// the review says identify a client. Never published. Platform trademarks (Salesforce, Veeva, LinkedIn...) are allowed.
const CLIENT_DENYLIST = [
  'Takeda', 'Bayer', 'Incyte', 'Amgen', 'Repatha', 'Lilly', 'Novartis', 'Ilaris', 'Illaris', 'Viatris', 'Sanofi', 'BioMarin', 'BeiGene',
  'Brukinsa', 'Amarin', 'Genmab', 'Ipsen', 'Dysport', 'Alcon', 'AstraZeneca', 'Becton Dickinson', 'krehkekosti', 'toutsurosteoporose',
  'PCSK9', 'hyperlipidemia', 'EUCAN', 'dry eye', 'Eloqua',
].map((n) => [n, new RegExp(`\\b${n}\\b`, 'i')]).concat([['BD', /\bBD\b/]]);
// Never in visible copy (client decisions 6 and 7; copy deck §0).
const BANNED = [['OCO', /\bOCO\b/i], ['Omnichannel Campaign Operations', /\bOmnichannel Campaign Operations\b/i],['OSO', /\bOSO\b/], ['OA', /\bOA\b/], ['Tandem', /\bTandem\b/i], ['virtual MSL', /\bvirtual (?:medical science liaisons?|MSLs?)\b/i], ['virtual rep', /\bvirtual (?:sales )?rep(?:resentative)?s?\b/i]];
const BROWSERS = {
  chrome: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  edge: process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
};
// Click an offer group the way a visitor does: in scroll mode the visible target is the pill
// overlay (the title button sits under it for keyboard and assistive tech); otherwise the button.
const clickGroup = async (pg, i, dbl = false) => {
  const pill = await pg.$(`[data-offer] .offer__item:nth-of-type(${i + 1}) .offer__pill`);
  const el = pill || (await pg.$$('[data-offer] button.offer__trigger'))[i];
  const opts = pill ? { position: { x: 24, y: 140 } } : {};   // inside the visible pill strip (the panel beyond it is clipped)
  if (dbl) await el.dblclick(opts); else await el.click(opts);
};
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, tablet: { width: 834, height: 1112 }, mobile: { width: 390, height: 844 } };
const AXE = readFileSync(join(ROOT, 'node_modules/axe-core/axe.min.js'), 'utf8');

if (!existsSync(join(ROOT, SITE_DIR, 'sitemap.xml'))) { console.error(`No build in ${SITE_DIR}/ (sitemap.xml missing). Build first.`); process.exit(2); }
rmSync(ART, { recursive: true, force: true });
if (!ISOLATED) rmSync(DATA, { recursive: true, force: true });
mkdirSync(ART, { recursive: true });

const results = { checks: [], pages: [], axe: [], overflow: [], console: [], csp: [], requests: [], banned: [], retiredLinks: [], wordCounts: [], pending: [], parentLinks: [], terms: [], ld: [] };
const check = (name, ok, detail = '') => { results.checks.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`); };

// The shared helper proves the port is ours (no hang on EADDRINUSE: it moves to a free port) and waits
// for /healthz. The rate-limit server no longer assumes PORT + 1 is free.
async function startServer(port, env = {}) {
  const srv = await serve({ port, env: { ...(ISOLATED ? { SITE_DIR } : {}), DATA_DIR: DATA, LEADS_RATE_MAX: '200', ...env } });
  srv.child.base = srv.base;
  return srv.child;
}
// Leads are stored in SQLite (DATA_DIR/ommo.db, server/lead-store.mjs); read them oldest first, in the
// record shape the server builds (offerGroup is the practice group for expert leads).
let leadRepo = null;
const leads = () => { leadRepo ||= openDb({ dataDir: DATA }); return leadRepo.leads.list({}, { limit: 100000, order: 'ASC' }).map((l) => ({ ...l, practiceGroup: l.offerGroup })); };
// Signed-in admin session for checks that need the admin lead inbox (created with the CLI, first password changed).
async function adminRequest(page) {
  let otp = '';
  await adminCli(['create-admin', '--email', 'qa-admin@ommo.local', '--name', 'QA Admin'], { dataDir: DATA, out: { log: (t) => { const m = /One-time password[^:]*: (\S+)/.exec(t); if (m) otp = m[1]; }, error: () => {} } });
  const login = await page.request.get(BASE + '/admin/login');
  const token = /name="_login" value="([^"]+)"/.exec(await login.text())[1];
  await page.request.post(BASE + '/admin/login', { form: { _login: token, email: 'qa-admin@ommo.local', password: otp } });
  const acct = await page.request.get(BASE + '/admin/account');
  const csrf = /name="_csrf" value="([^"]+)"/.exec(await acct.text())[1];
  const pw = 'tulip harbour reviewer 2026';   // not built from the email (password deny-list)
  await page.request.post(BASE + '/admin/account', { form: { _csrf: csrf, current: otp, password: pw, confirm: pw } });
  return page.request;
}
const CONSENT_V = JSON.parse(readFileSync(join(ROOT, 'content/site.json'), 'utf8')).consentText.version;
const COOKIE_V = JSON.parse(readFileSync(join(ROOT, 'content/site.json'), 'utf8')).analytics.consentVersion;   // cookie banner consent (separate from the form privacy text version)
const events = () => existsSync(join(DATA, 'events.jsonl')) ? readFileSync(join(DATA, 'events.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];

async function newPage(browser, vp, { consent = 'granted' } = {}) {
  const ctx = await browser.newContext({ viewport: VIEWPORTS[vp], acceptDownloads: true });
  if (consent) await ctx.addInitScript(([c, v]) => { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: c, version: v, at: 'test' })); }, [consent, COOKIE_V]);
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') results.console.push({ url: page.url(), text: m.text() }); });
  page.on('pageerror', (e) => results.console.push({ url: page.url(), text: `pageerror: ${e.message}` }));
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('/nope') && !r.url().includes('sig=bad')) results.requests.push({ url: r.url(), status: r.status() }); });
  await page.addInitScript(() => { document.addEventListener('securitypolicyviolation', (e) => { console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`); }); });
  return { ctx, page };
}
// Simulate a human who had the form open for 10 s (the server flags faster submissions for review).
const backdate = (page, sel = 'body') => page.$$eval(`${sel} form[data-lead-form]`, (forms) => forms.forEach((fm) => fm.setAttribute('data-opened', String(performance.now() - 10000))));
// The forms' bot check for direct API posts: fetch a challenge and solve it (the browser does this in forms.js).
const powToken = async (page, purpose = 'lead') => {
  const ch = await (await page.request.get(`${BASE}/api/pow?for=${purpose}`)).json();
  const lz = (b) => { let n = 0; for (const x of b) { if (x === 0) { n += 8; continue; } return n + Math.clz32(x) - 24; } return n; };
  const nonce = (await solvePow(ch.challenge, ch.difficulty)).split(':').pop();   // non-blocking (helpers/serve.mjs)
  return `${ch.challenge}:${nonce}`;
};

const server = await startServer(PORT);
BASE = server.base;
const sitemap = readFileSync(join(ROOT, SITE_DIR, 'sitemap.xml'), 'utf8');
const paths = [...sitemap.matchAll(/<loc>[^<]*?(\/[^<]*)<\/loc>/g)].map((m) => m[1].replace(/^https?:\/\/[^/]+/, ''));
const extra = ['/design-system/', '/__review/', '/thanks/', '/partner-access/'];
const allPaths = [...new Set([...paths.map((p) => new URL(p, 'http://x').pathname), ...extra])];

const chrome = await chromium.launch({ executablePath: BROWSERS.chrome, headless: true });

// ------------------------------------------------------------------ crawl
for (const vp of Object.keys(VIEWPORTS)) {
  const { ctx, page } = await newPage(chrome, vp);
  for (const p of allPaths) {
    const t0 = Date.now();
    const resp = await page.goto(BASE + p, { waitUntil: 'load' });
    const ms = Date.now() - t0;
    if (vp === 'desktop') results.pages.push({ path: p, status: resp.status(), ms });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) results.overflow.push({ vp, path: p, px: overflow });
    if (vp !== 'tablet' || ['/', '/rfp/', '/contact/', '/proof/'].includes(p)) {
      await page.evaluate(AXE);
      const axe = await page.evaluate(async () => {
        const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
        return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, target: v.nodes[0]?.target?.join(' ') }));
      });
      axe.forEach((v) => results.axe.push({ vp, path: p, ...v }));
    }
    if (vp === 'desktop') {
      // Visible copy (text, title, alt, aria-label, meta) never uses internal or retired names.
      const seen = await page.evaluate(() => ({
        text: document.title + ' ' + document.body.innerText + ' ' + [...document.querySelectorAll('[alt],[aria-label],meta[content]')].map((e) => e.getAttribute('alt') || e.getAttribute('aria-label') || e.getAttribute('content')).join(' '),
        hrefs: [...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href')),
        words: location.pathname.startsWith('/what-we-do/') ? (document.querySelector('main')?.innerText || '').split(/\s+/).filter(Boolean).length : 0,
        // Owner decisions (13 Oct 2026): no placeholders, photograph slots, person slots or verify flags anywhere.
        pending: document.querySelectorAll('[data-placeholder], .ph, .img-slot, .person-card, .vf, [data-verify]').length,
        // Parent-site links (owner, 13 Oct 2026): every <a> to indegene.com (not this site's own host).
        parent: [...document.querySelectorAll('a[href]')].filter((a) => /^https?:\/\/(www\.)?indegene\.com(\/|$)/i.test(a.href)).map((a) => ({ href: a.href.replace(/\/$/, ''), dialog: !!a.closest('dialog') })),
        srcLines: (document.body.innerText.match(/Source: indegene\.com/g) || []).length,
        // Sprint 4: structured data and main-content words, for the SEO checks after the crawl.
        ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((x) => x.textContent),
        mainWords: (document.querySelector('main')?.innerText || '').split(/\s+/).filter(Boolean).length,
      }));
      // Terminology lint (UX P2-2): one form of each term in visible copy (src/lib/seo.mjs TERMINOLOGY).
      if (p !== '/__review/' && p !== '/design-system/') for (const t of TERMINOLOGY) { const m = seen.text.match(t.banned); if (m) results.terms.push(`"${m[0]}" on ${p} (use "${t.use}")`); }
      results.ld.push({ path: p, ld: seen.ld, words: seen.mainWords });
      if (seen.pending && p !== '/__review/') results.pending.push(`${p} (${seen.pending})`);
      if (p !== '/__review/') for (const [name, re] of BANNED) if (re.test(seen.text)) results.banned.push(`${name} on ${p}`);
      for (const h of seen.hrefs) {
        const path = h.split(/[?#]/)[0];
        if (REDIRECTS[path] || RETIRED.some((r) => path.includes(`/${r}/`))) results.retiredLinks.push(`${p} -> ${h}`);
      }
      if (seen.words) results.wordCounts.push({ path: p, words: seen.words });
      results.parentLinks.push({ path: p, links: seen.parent, srcLines: seen.srcLines });
    }
  }
  await ctx.close();
}
check('All sitemap pages return 200', results.pages.filter((p) => p.path !== '/__review/').every((p) => p.status === 200), `${results.pages.length} pages`);
check('No horizontal overflow at any viewport', results.overflow.length === 0, results.overflow.slice(0, 5).map((o) => `${o.vp} ${o.path} +${o.px}px`).join('; '));
const serious = results.axe.filter((v) => ['serious', 'critical'].includes(v.impact));
check('No visible "OCO", "OSO", "OA", "Tandem", "virtual MSL" or "virtual rep" on any page', results.banned.length === 0, [...new Set(results.banned)].slice(0, 8).join('; '));
check('No internal link points to a retired or redirected URL', results.retiredLinks.length === 0, [...new Set(results.retiredLinks)].slice(0, 8).join('; '));
{
  // Parent-site links kept to the minimum (owner, 13 Oct 2026): the footer endorsement (indegene.com) and the
  // Privacy Policy everywhere, plus one source link on an adapted case page. Links inside the closed download
  // dialog (its privacy consent) are not part of the page and are counted only for the destination rule.
  const HOME_URL = 'https://www.indegene.com';
  const PRIVACY = content('site').policies.privacy.replace(/\/$/, '');
  const bad = [];
  for (const { path, links, srcLines } of results.parentLinks) {
    const k = CASES.find((x) => path === `/case-studies/${x.slug}/`);
    const allowed = new Set([HOME_URL, PRIVACY, ...(k?.parentUrl ? [k.parentUrl] : [])]);
    const onPage = links.filter((l) => !l.dialog);
    if (onPage.length > 3) bad.push(`${path}: ${onPage.length} links`);
    if (new Set(links.map((l) => l.href)).size > (k?.parentUrl ? 3 : 2)) bad.push(`${path}: ${new Set(links.map((l) => l.href)).size} destinations`);
    const other = links.filter((l) => !allowed.has(l.href)).map((l) => l.href);
    if (other.length) bad.push(`${path}: ${other.join(' ')}`);
    if (links.filter((l) => l.href === HOME_URL).length !== 1) bad.push(`${path}: endorsement link x${links.filter((l) => l.href === HOME_URL).length}`);
    if (k?.parentUrl && links.filter((l) => l.href === k.parentUrl).length !== 1) bad.push(`${path}: case source x${links.filter((l) => l.href === k.parentUrl).length}`);
    if (srcLines > 1) bad.push(`${path}: "Source: indegene.com" x${srcLines}`);
  }
  const n = results.parentLinks.map((x) => x.links.filter((l) => !l.dialog).length);
  check('No page has more than 3 indegene.com links (endorsement, Privacy Policy, one case source); no other parent-site link', bad.length === 0, bad.slice(0, 8).join('; ') || `${n.length} pages, max ${Math.max(...n)}, total ${n.reduce((a, b) => a + b, 0)}`);
}
check('Terminology lint: no banned variant ("white space", "Talk to the team", "Talk to an expert", ...) in visible copy', results.terms.length === 0, [...new Set(results.terms)].slice(0, 8).join('; '));
{
  // Sprint 4 SEO: one mergeable Organization with the practice as its department; Article dates and author
  // on every case; FAQPage valid wherever it appears; industry pages with 500+ words, FAQs and 2+ case links.
  const bad = [];
  const parsed = results.ld.map((x) => { try { return { ...x, nodes: x.ld.map((t) => JSON.parse(t)) }; } catch (e) { bad.push(`${x.path}: invalid JSON-LD`); return { ...x, nodes: [] }; } });
  for (const { path, nodes } of parsed) {
    if (path === '/__review/' || path === '/design-system/') continue;
    const orgs = nodes.filter((n) => n['@type'] === 'Organization');
    const o = orgs[0];
    if (orgs.length !== 1 || o['@id'] !== 'https://www.indegene.com/#organization' || o.department?.['@id'] !== 'https://ommo.indegene.com/#practice' || !o.department?.logo?.url) bad.push(`${path}: Organization`);
    for (const n of nodes.filter((x) => x['@type'] === 'FAQPage')) if (!n.mainEntity?.length || n.mainEntity.some((q) => !q.name || !q.acceptedAnswer?.text)) bad.push(`${path}: FAQPage`);
    if (nodes.filter((x) => x['@type'] === 'FAQPage').length > 1) bad.push(`${path}: more than one FAQPage`);
    if (/^\/case-studies\/[a-z0-9-]+\/$/.test(path)) {
      const a = nodes.find((x) => x['@type'] === 'Article');
      if (!a || !a.datePublished || !a.dateModified || a.author?.['@id'] !== 'https://ommo.indegene.com/#practice' || !a.image) bad.push(`${path}: Article dates, author or image`);
    }
  }
  check('Structured data: one Organization (indegene.com @id) with the practice department and logo; case Articles dated with author and image; FAQPage valid', bad.length === 0, bad.slice(0, 8).join('; ') || `${parsed.length} pages`);
  const ind = parsed.filter((x) => /^\/who-we-serve\/[a-z0-9-]+\/$/.test(x.path));
  const thin = [];
  for (const x of ind) {
    const faq = x.nodes.some((n) => n['@type'] === 'FAQPage');
    const html = readFileSync(join(ROOT, SITE_DIR, x.path, 'index.html'), 'utf8');
    const caseLinks = new Set([...html.matchAll(/id="proof"[\s\S]*?<\/section>/g)].flatMap((m) => [...m[0].matchAll(/href="\/case-studies\/([a-z0-9-]+)\/"/g)].map((y) => y[1])));
    if (x.words < 500 || !faq || caseLinks.size < 2) thin.push(`${x.path} ${x.words} words, FAQ ${faq}, ${caseLinks.size} cases`);
  }
  check('Industry pages: 500+ words, FAQs shown and marked up, 2+ matched case studies', ind.length > 0 && thin.length === 0, (thin.length ? thin : ind.map((x) => `${x.path} ${x.words}`)).join('; '));
}
check('No placeholder, photograph slot, person slot or verify flag on any page', results.pending.length === 0, results.pending.slice(0, 8).join('; '));
{
  // Cap: 800 words of main content, with a 50-word allowance (8 Oct 2026) for the promise lines and
  // proof blocks added at sign-off. Re-measured with a whitespace split (the earlier split counted
  // runs between letters "s"): the longest offering pages are 807 and 810 words.
  const WORD_CAP = 850;
  const over = results.wordCounts.filter((w) => w.path !== '/what-we-do/' && w.words > WORD_CAP);
  check(`Every offering page under /what-we-do/ stays within ${WORD_CAP} words (main content)`, over.length === 0, (over.length ? over : results.wordCounts).slice(0, 9).map((w) => `${w.path} ${w.words}`).join('; '));
}
check('No serious/critical axe-core violations', serious.length === 0, [...new Set(serious.map((v) => `${v.id} (${v.path} ${v.vp}: ${v.target})`))].slice(0, 8).join('; '));

// ------------------------------------------------------------------ screenshots
for (const vp of ['desktop', 'mobile']) {
  const { ctx, page } = await newPage(chrome, vp);
  for (const [name, p] of [['home', '/'], ['services', '/what-we-do/'], ['service', '/what-we-do/campaign-operations/'], ['eventops', '/eventops/'], ['ai', '/ai/'], ['how', '/how-we-work/'], ['serve', '/who-we-serve/'], ['library', '/case-studies/'], ['case', '/case-studies/multiple-sclerosis-launch-whitespace/'], ['rfp', '/rfp/'], ['contact', '/contact/']]) {
    await page.goto(BASE + p, { waitUntil: 'networkidle' });
    await page.screenshot({ path: join(ART, `${vp}-${name}.png`), fullPage: true });
  }
  await ctx.close();
}

// ------------------------------------------------------------------ functional (Chrome)
{
  // Consent: nothing is sent before a choice; events flow after accepting.
  const { ctx, page } = await newPage(chrome, 'desktop', { consent: null });
  const sent = [];
  page.on('request', (r) => { if (r.url().includes('/api/events')) sent.push(r.url()); });
  await page.goto(BASE + '/');
  check('Consent banner shown on first visit', await page.isVisible('[data-consent]'));
  await page.click('a[data-cta="hero_expert"]');
  await page.waitForLoadState('load');
  check('No analytics requests before consent', sent.length === 0, `${sent.length} sent`);
  await page.click('[data-consent-choice="granted"]');
  await page.waitForTimeout(400);
  check('Analytics events sent after consent', sent.length > 0, `${sent.length} requests`);
  await page.click('[data-consent-open]');
  check('Cookie settings reopens the banner', await page.isVisible('[data-consent]'));
  await ctx.close();
}
{
  const { ctx, page } = await newPage(chrome, 'desktop');
  await page.goto(BASE + '/');
  // Mega menu keyboard
  await page.focus('[aria-controls="mega-services"]');
  await page.keyboard.press('Enter');
  check('Mega menu opens from keyboard', await page.isVisible('#mega-services'));
  await page.keyboard.press('Escape');
  check('Escape closes the mega menu', !(await page.isVisible('#mega-services')));
  {
    const mega = await page.$eval('#mega-services', (m) => ({
      cols: [...m.querySelectorAll('.mega__col')].map((col) => ({ title: col.querySelector('.mega__col-title')?.textContent.replace(/\s+/g, ' ').trim(), links: [...col.querySelectorAll('a')].map((a) => a.getAttribute('href')) })),
      all: [...m.querySelectorAll('a')].map((a) => a.getAttribute('href')),
    }));
    const expectCols = OFFER.groups.map((g) => [`/what-we-do/#wwd-${g.id}`, ...g.items.filter((it) => !it.kind).map((it) => it.href)]);
    check('Mega menu "What we do" has the four offer groups as columns with their offerings', mega.cols.length === OFFER.groups.length && mega.cols.every((col, i) => JSON.stringify(col.links) === JSON.stringify(expectCols[i]) && col.title.includes(OFFER.groups[i].short)), mega.cols.map((col) => `${col.title}: ${col.links.length}`).join(' | '));
    check('Mega menu links to no retired page', !mega.all.some((h) => RETIRED.some((r) => h.includes(r))) && mega.all.includes('/what-we-do/') && mega.all.includes('/ai/'));
    const foot = await page.$$eval('#site-footer .footer__col', (cols) => cols.map((col) => ({ h: col.querySelector('h2').textContent.trim(), n: col.querySelectorAll('a').length, hrefs: [...col.querySelectorAll('a')].map((a) => a.getAttribute('href')) })));
    // The parent-site "Indegene" column was removed (owner, 13 Oct 2026); the legal row keeps only the Privacy Policy as a parent link.
    const legal = await page.$$eval('#site-footer .footer__legal a', (as) => as.map((a) => a.getAttribute('href')));
    check('Footer legal row: Privacy Policy (indegene.com), this site\'s Cookie Policy and the accessibility statement only', JSON.stringify(legal) === JSON.stringify([content('site').policies.privacy, '/cookies/', '/trust/#accessibility']), legal.join(', '));
    check('Footer has three columns (What we do, Who we serve, Practice) and no parent-site column', JSON.stringify(foot.map((f) => f.h)) === JSON.stringify(['What we do', 'Who we serve', 'Practice']) && !foot.flatMap((f) => f.hrefs).some((h) => /indegene\.com/.test(h)) && foot[0].n === OFFERINGS.length + 1 && foot[2].hrefs.includes('/rfp/') && !foot.flatMap((f) => f.hrefs).includes('/partner-access/'), foot.map((f) => `${f.h} (${f.n})`).join(', '));
  }
  // Offer panels (What we offer): single-open accordion on / and /what-we-do/
  for (const [path, prefix] of [['/', 'home'], ['/what-we-do/', 'wwd']]) {
    await page.goto(BASE + path);
    const root = '[data-offer]';
    await page.waitForSelector(`${root}[data-offer-ready]`);
    const state = () => page.$$eval(`${root} .offer__item`, (items) => items.map((it) => ({ id: it.id, open: it.classList.contains('is-open'), expanded: it.querySelector('.offer__trigger').getAttribute('aria-expanded'), hidden: it.querySelector('.offer__panel').hidden })));
    let st = await state();
    check(`Offer panels ${path}: four groups, only the first open on load`, st.length === OFFER.groups.length && st[0].open && !st[0].hidden && st.slice(1).every((x) => !x.open && x.hidden && x.expanded === 'false'), st.map((x) => `${x.id}:${x.open ? 'open' : 'closed'}`).join(' '));
    await clickGroup(page, 1);
    await page.waitForFunction((id) => document.getElementById(id)?.classList.contains('is-open') && document.querySelectorAll('[data-offer] .offer__item.is-open').length === 1, `${prefix}-${OFFER.groups[1].id}`, { timeout: 3000 }).catch(() => {});
    st = await state();
    check(`Offer panels ${path}: clicking a group opens it and collapses the other`, st[1].open && !st[1].hidden && st[1].expanded === 'true' && !st[0].open && st[0].hidden && st.filter((x) => x.open).length === 1);
    // Keyboard: arrows move between headers, Enter opens.
    await page.focus(`#${prefix}-${OFFER.groups[1].id}-btn`);
    await page.keyboard.press('ArrowDown');
    const focused = await page.evaluate(() => document.activeElement?.id);
    await page.keyboard.press('Enter');
    await page.waitForFunction((id) => document.getElementById(id)?.classList.contains('is-open') && document.querySelectorAll('[data-offer] .offer__item.is-open').length === 1, `${prefix}-${OFFER.groups[2].id}`, { timeout: 3000 }).catch(() => {});
    st = await state();
    check(`Offer panels ${path}: ArrowDown moves focus to the next header and Enter opens it`, focused === `${prefix}-${OFFER.groups[2].id}-btn` && st[2].open && !st[2].hidden && st.filter((x) => x.open).length === 1, `focus ${focused}`);
    await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp');
    const wrapped = await page.evaluate(() => document.activeElement?.id);
    check(`Offer panels ${path}: arrow keys wrap around`, wrapped === `${prefix}-${OFFER.groups[OFFER.groups.length - 1].id}-btn`, wrapped);
    // Every offering card is linked to its page.
    const cardHrefs = await page.$$eval(`${root} .offer-card`, (as) => as.map((a) => a.getAttribute('href')));
    check(`Offer panels ${path}: every offering is linked and no retired page is`, OFFERINGS.every((it) => cardHrefs.includes(it.href)) && !cardHrefs.some((h) => RETIRED.some((r) => h.includes(r))));
  }
  await page.goto(BASE + '/what-we-do/#wwd-growth');
  await page.waitForSelector('[data-offer][data-offer-ready]');
  await page.waitForFunction(() => document.getElementById('wwd-growth')?.classList.contains('is-open') && document.querySelectorAll('[data-offer] .offer__item.is-open').length === 1, null, { timeout: 3000 }).catch(() => {});
  {
    const st = await page.$$eval('[data-offer] .offer__item', (items) => items.map((it) => ({ id: it.id, open: it.classList.contains('is-open') })));
    const inView = await page.$eval('#wwd-growth', (e) => { const r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
    // From the mega menu, a group title opens that group on /what-we-do/.
    const mp = await chrome.newPage({ viewport: VIEWPORTS.desktop });
    await mp.goto(BASE + '/');
    await mp.click('[aria-controls="mega-services"]');
    await mp.click('#mega-services a[href="/what-we-do/#wwd-marketing-media"]');
    await mp.waitForURL('**/what-we-do/#wwd-marketing-media');
    await mp.waitForSelector('[data-offer][data-offer-ready]');
    check('Mega menu group title opens that group on /what-we-do/', await mp.$eval('#wwd-marketing-media', (e) => e.classList.contains('is-open')));
    await mp.close();
    check('Deep link /what-we-do/#wwd-growth opens Growth & Visibility and scrolls to it', st.find((x) => x.id === 'wwd-growth')?.open && st.filter((x) => x.open).length === 1 && inView, st.filter((x) => x.open).map((x) => x.id).join(','));
  }
  {
    // Without JavaScript every group is readable: all panels shown, every offering linked.
    const noJs = await chrome.newContext({ viewport: VIEWPORTS.desktop, javaScriptEnabled: false });
    const nj = await noJs.newPage();
    for (const path of ['/', '/what-we-do/']) {
      await nj.goto(BASE + path);
      const r = await nj.$$eval('[data-offer] .offer__item', (items) => items.map((it) => { const pn = it.querySelector('.offer__panel'); const b = pn.getBoundingClientRect(); return { visible: !pn.hidden && getComputedStyle(pn).display !== 'none' && getComputedStyle(pn).visibility !== 'hidden' && b.height > 0, links: [...pn.querySelectorAll('a')].filter((a) => a.getBoundingClientRect().height > 0).map((a) => a.getAttribute('href')) }; }));
      const links = r.flatMap((x) => x.links);
      check(`Offer panels ${path} without JavaScript: all groups readable and every offering linked`, r.length === OFFER.groups.length && r.every((x) => x.visible) && OFFERINGS.every((it) => links.includes(it.href)), r.map((x) => (x.visible ? 'shown' : 'HIDDEN')).join(' '));
    }
    await noJs.close();
  }
  // ---- Deep links into /how-we-work/ land on their target, even when fonts load late (owner report, 9 Oct 2026):
  // the pinned drawing must never cover the #workflow heading.
  {
    const dc = await chrome.newContext({ viewport: { width: 1440, height: 900 } });
    await dc.addInitScript(([v]) => { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: v, at: 'test' })); }, [COOKIE_V]);
    await dc.route('**/*.woff2', async (r) => { await new Promise((ok) => setTimeout(ok, 2000)); await r.continue(); });
    const dp = await dc.newPage();
    for (const hash of ['#workflow', '#team']) {
      await dp.goto(BASE + '/how-we-work/' + hash, { waitUntil: 'load' }); await dp.waitForTimeout(1200);
      const r = await dp.evaluate((hs) => { const t = document.getElementById(hs.slice(1)).getBoundingClientRect(); const hd = document.querySelector('.hdr').getBoundingClientRect(); const h2 = document.querySelector('#workflow h2').getBoundingClientRect(); const pin = document.querySelector('.hw-pin').getBoundingClientRect(); return { top: Math.round(t.top), hdr: Math.round(hd.bottom), covered: h2.bottom > hd.bottom && h2.top < innerHeight && pin.top < h2.bottom - 2 && pin.bottom > h2.top }; }, hash);
      check(`Deep link /how-we-work/${hash} lands on its target with the drawing clear of the heading (late fonts)`, !r.covered && r.top >= r.hdr - 2 && r.top <= r.hdr + 140, JSON.stringify(r));
    }
    await dc.close();
  }
  // ---- Short laptop screens at 100% zoom (owner report, 8 Oct 2026): 1366x768 and 1080p at
  // 125-150% Windows scaling leave 600-730 CSS px of height. Motion stays on and frames fit.
  for (const [zw, zh] of [[1366, 625], [1280, 600]]) {
    const zc = await chrome.newContext({ viewport: { width: zw, height: zh } });
    await zc.addInitScript(([v]) => { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: v, at: 'test' })); }, [COOKIE_V]);
    const zp = await zc.newPage();
    zp.on('pageerror', (e) => results.console.push({ url: zp.url(), text: `pageerror: ${e.message}` }));
    await zp.goto(BASE + '/'); await zp.waitForSelector('[data-offer][data-offer-ready]');
    const hz = await zp.evaluate(() => { const he = document.querySelector('.hero').getBoundingClientRect(); return { bottom: Math.round(he.bottom), vh: innerHeight, mode: document.querySelector('[data-offer]').getAttribute('data-offer-mode') }; });
    check(`Short screen ${zw}x${zh}: hero fits the first screen and the offer panels still unfold with scroll`, hz.bottom <= hz.vh + 1 && hz.mode === 'scroll', `hero ends ${hz.bottom}/${hz.vh}, mode ${hz.mode}`);
    await zp.goto(BASE + '/how-we-work/'); await zp.waitForTimeout(600);
    const top = await zp.evaluate(() => document.querySelector('.hw-pin').getBoundingClientRect().top + scrollY);
    await zp.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(top + 400)); await zp.waitForTimeout(800);
    const xz = await zp.evaluate(() => { const pin = document.querySelector('.hw-inner').getBoundingClientRect(); const hd = document.querySelector('.hdr').getBoundingClientRect(); return { animated: getComputedStyle(document.querySelector('.hw-part--plan')).animationName === 'hw-left', top: Math.round(pin.top), bottom: Math.round(pin.bottom), hdr: Math.round(hd.bottom), vh: innerHeight }; });
    check(`Short screen ${zw}x${zh}: How we work drawing animates (CSS scroll-driven) and its sticky frame fits below the header`, xz.animated && xz.top >= xz.hdr - 1 && xz.bottom <= xz.vh + 1, JSON.stringify(xz));
    await zc.close();
  }
  // ---- Offer panels unfold with scroll on desktop (client request, 8 Oct 2026)
  {
    const geo = (pg) => pg.evaluate(() => {
      const t = document.querySelector('[data-offer-track]'); const r = document.querySelector('[data-offer]');
      const n = r.querySelectorAll('.offer__item').length; const frame = t.querySelector('.offer__frame');
      const top = parseFloat(t.style.getPropertyValue('--offer-top')) || 0;
      return { mode: r.getAttribute('data-offer-mode'), n, top, trackTop: t.getBoundingClientRect().top + scrollY, step: parseFloat(t.style.getPropertyValue('--offer-step')) || (parseFloat(t.style.height) - frame.offsetHeight) / n, range: parseFloat(t.style.height) - frame.offsetHeight };
    });
    const openIdx = (pg) => pg.$$eval('[data-offer] .offer__item', (its) => its.map((it) => it.classList.contains('is-open')));
    for (const vpw of [[1440, 900], [1024, 768]]) {
      const sc = await chrome.newContext({ viewport: { width: vpw[0], height: vpw[1] } });
      await sc.addInitScript(([v]) => { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: v, at: 'test' })); }, [COOKIE_V]);
      const sp = await sc.newPage();
      sp.on('pageerror', (e) => results.console.push({ url: sp.url(), text: `pageerror: ${e.message}` }));
      for (const path of ['/what-we-do/', '/']) {
        await sp.goto(BASE + path);
        await sp.waitForSelector('[data-offer][data-offer-ready]');
        const g = await geo(sp);
        // Scroll through the track: the open group follows the scroll position, one at a time.
        const seen = [];
        for (let i = 0; i < g.n; i++) {
          await sp.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(g.trackTop - g.top + (i + 0.5) * g.step));
          await sp.waitForTimeout(350);   // let the slide and any re-measure settle (busy machines)
          const st = await openIdx(sp);
          seen.push(st.filter(Boolean).length === 1 ? st.indexOf(true) : -1);
        }
        // Containment: sampled through every slide, no group leaves the row and the page never
        // scrolls sideways (regression: panels grew without bound inside the home page's grid).
        let contained = true, worst = '';
        for (let k = 0; k <= 24; k++) {
          await sp.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(g.trackTop - g.top + (k / 24) * g.range));
          await sp.waitForTimeout(320);   // the slide eases over 220ms; measure the settled frame
          const c = await sp.evaluate(() => { const row = document.querySelector('[data-offer]').getBoundingClientRect(); const right = Math.max(...[...document.querySelectorAll('[data-offer] .offer__item')].map((i) => { const r = i.getBoundingClientRect(); const cp = (i.style.clipPath || '').split(' '); const cut = cp[0] && cp[0].indexOf('inset') === 0 ? parseFloat(cp[1]) || 0 : 0; return r.right - cut; }));   /* visible extent: panels are clipped to their slide width */ return { ok: right <= row.right + 5 && /* the row clips; allow sub-transition rounding */ document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1, right: Math.round(right), row: Math.round(row.right) }; });
          if (!c.ok) { contained = false; worst = `items end at ${c.right}px, row at ${c.row}px`; break; }
        }
        check(`Offer panels ${path} at ${vpw[0]}: sliding panels stay inside the row (no sideways overflow)`, contained, worst);
        // The frame is pinned below the sticky header while the track scrolls.
        const pinned = await sp.evaluate(() => { const r = document.querySelector('[data-offer]').getBoundingClientRect(); const h = document.querySelector('.hdr').getBoundingClientRect(); return r.top >= h.bottom - 1 && r.bottom <= innerHeight + 1; });
        check(`Offer panels ${path} at ${vpw[0]}: scrolling through the section opens 01 to 04 in turn, pinned below the header`, g.mode === 'scroll' && seen.join() === [...Array(g.n).keys()].join() && pinned, `mode ${g.mode}, open ${seen.join(' ')}, pinned ${pinned}`);
        // A title click scrolls to that group's place in the track, so scroll and state agree.
        await sp.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(g.trackTop - g.top + 0.5 * g.step));
        await sp.waitForTimeout(150);
        await clickGroup(sp, 2);
        await sp.waitForTimeout(1600);
        const band = await sp.evaluate(([top, step]) => Math.floor((top - document.querySelector('[data-offer-track]').getBoundingClientRect().top) / step), [g.top, g.step]);
        const st = await openIdx(sp);
        check(`Offer panels ${path} at ${vpw[0]}: clicking group 03 scrolls to its position and keeps it open`, band === 2 && st[2] && st.filter(Boolean).length === 1, `band ${band}, open ${st.indexOf(true)}`);
      }
      // Double-click guard (QA D1): the second click never lands on a card link of the group that opened.
      let navs = 0;
      for (let k = 0; k < 6; k++) {
        await sp.goto(BASE + '/what-we-do/');
        await sp.waitForSelector('[data-offer][data-offer-ready]');
        await clickGroup(sp, 1 + (k % 3), true);
        await sp.waitForTimeout(400);
        if (!sp.url().startsWith(BASE + '/what-we-do/') || new URL(sp.url()).pathname !== '/what-we-do/') navs++;
      }
      check(`Offer panels at ${vpw[0]}: double-clicking a closed group 6 times never navigates away (QA D1)`, navs === 0, `${navs} navigations`);
      await sc.close();
    }
    // Reduced motion: no tall track; a click accordion that does not move the page.
    const rm = await chrome.newContext({ viewport: VIEWPORTS.desktop, reducedMotion: 'reduce' });
    await rm.addInitScript(([v]) => { localStorage.setItem('ommo-consent', JSON.stringify({ analytics: 'denied', version: v, at: 'test' })); }, [COOKIE_V]);
    const rp = await rm.newPage();
    await rp.goto(BASE + '/what-we-do/');
    await rp.waitForSelector('[data-offer][data-offer-ready]');
    await rp.$eval('#offer', (e) => e.scrollIntoView({ block: 'start' }));
    const y0 = await rp.evaluate(() => scrollY);
    // A raw pointer click: Playwright's click() would scroll the target into view itself.
    const bb = await rp.$eval('#wwd-marketing-media-btn', (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + Math.min(r.height, innerHeight - r.top) / 2]; });
    await rp.mouse.click(bb[0], bb[1]);
    await rp.waitForTimeout(300);
    const rmState = await rp.evaluate(() => ({ mode: document.querySelector('[data-offer]').getAttribute('data-offer-mode'), h: document.querySelector('[data-offer-track]').style.height, open: document.querySelector('#wwd-marketing-media').classList.contains('is-open'), y: scrollY }));
    check('Offer panels with reduced motion: click accordion, no scroll track, the page does not move', rmState.mode === 'click' && !rmState.h && rmState.open && Math.abs(rmState.y - y0) < 2, JSON.stringify(rmState));
    let rmNavs = 0;
    for (let k = 0; k < 6; k++) {
      await rp.goto(BASE + '/what-we-do/');
      await rp.waitForSelector('[data-offer][data-offer-ready]');
      const b = await rp.$$('[data-offer] button.offer__trigger');
      await b[1 + (k % 3)].dblclick();
      await rp.waitForTimeout(300);
      if (new URL(rp.url()).pathname !== '/what-we-do/') rmNavs++;
    }
    check('Offer panels with reduced motion: double-clicking a closed group never navigates away (QA D1)', rmNavs === 0, `${rmNavs} navigations`);
    await rm.close();
  }
  // Same-page mega-menu link closes the menu (QA D6, UX P1-2).
  await page.goto(BASE + '/what-we-do/');
  await page.waitForSelector('[data-offer][data-offer-ready]');
  await page.click('[aria-controls="mega-services"]');
  await page.click('#mega-services a[href="/what-we-do/#wwd-growth"]');
  await page.waitForTimeout(1600);
  check('Mega menu closes after a same-page link and the group opens', !(await page.isVisible('#mega-services')) && (await page.$eval('#wwd-growth', (e) => e.classList.contains('is-open'))));
  // Header lockup: the logo image (alt: the full name) is the link home; "a practice of Indegene" sits beside it as plain text (no link,
  // no indegene.com link in the header). The footer keeps the endorsement line.
  {
    const lock = await page.$eval('.hdr .brand-lockup', (e) => ({
      link: e.querySelector('a.brand img')?.getAttribute('alt') || '',
      logoShown: (e.querySelector('a.brand img')?.naturalWidth || 0) > 0,
      href: e.querySelector('a.brand')?.getAttribute('href'),
      endorse: e.querySelector('.brand__endorse')?.innerText.replace(/\s+/g, ' ').trim() || '',
      endorseInLink: !!e.querySelector('.brand__endorse')?.closest('a'),
      parentLinks: [...e.closest('.hdr').querySelectorAll('a[href*="indegene.com"]')].length,
      visible: e.querySelector('.brand__endorse')?.getBoundingClientRect().width > 0,
    }));
    const endorse = await page.$eval('.footer__endorse', (e) => e.textContent);
    check('Header lockup shows the logo with the full name (link home) and "a practice of Indegene" as plain text; the footer keeps the endorsement',
      /^Omnichannel Marketing & Media Operations\b/.test(lock.link) && lock.logoShown && lock.href === '/' && lock.endorse === 'a practice of Indegene' && !lock.endorseInLink && lock.visible && lock.parentLinks === 0 && /practice of/i.test(endorse), JSON.stringify(lock));
  }
  // EventOps copy: virtual and hybrid formats on the named event platforms.
  {
    await page.goto(BASE + '/eventops/');
    const plat = await page.$eval('#platforms', (e) => e.textContent);
    const missing = ['Cvent', 'Zoom', 'Microsoft Teams', 'ON24', 'SpotMe'].filter((n) => !plat.includes(n));
    check('EventOps lists its event platforms (Cvent, Zoom, Microsoft Teams, ON24, SpotMe)', missing.length === 0, missing.join(', '));
  }
  // Tooltip (glossary term component, shown in the design system)
  await page.goto(BASE + '/design-system/');
  await page.focus('.term__btn'); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');   // keyboard modality, as a real keyboard user
  check('Glossary tooltip visible on focus', await page.$eval('.term__btn + .tip', (e) => getComputedStyle(e).display === 'block'));
  await page.goto(BASE + '/');
  // Homepage first view fits the screen (1440x900)
  const heroBottom = await page.$eval('.hero', (e) => e.getBoundingClientRect().bottom);
  check('Homepage hero fits within the first screen', heroBottom <= 900, `hero ends at ${Math.round(heroBottom)}px`);
  // Exploded lifecycle lives on How we work: animates on desktop, every stage linked
  await page.goto(BASE + '/how-we-work/');
  check('How we work lists every stage once, each with an anchor', (await page.$$('#workflow [id^="stage-"]')).length === JSON.parse(readFileSync(join(ROOT, 'content/lifecycle.json'), 'utf8')).stages.length);
  check('Exploded lifecycle animates on desktop (CSS scroll-driven, no GSAP)', await page.evaluate(() => !window.gsap && !document.querySelector('script[src*="gsap"]') && getComputedStyle(document.querySelector('[data-xp] .hw-part--plan')).animationName === 'hw-left'));
  // Verify flags: every flag was resolved (13 Oct 2026), so /about/ shows none. If one is added again,
  // it must show by default in review builds and the review toggle must hide it.
  await page.goto(BASE + '/about/');
  const vfCount = await page.$$eval('.vf', (v) => v.length);
  if (vfCount && await page.$('[data-flags-toggle]')) {
    const vfShown = await page.$$eval('.vf', (v) => v.some((e) => getComputedStyle(e).display !== 'none'));
    await page.click('[data-flags-toggle]');
    const vfHidden = await page.$$eval('.vf', (v) => v.every((e) => getComputedStyle(e).display === 'none'));
    check('Verify flags shown by default and hidden by the review toggle', vfHidden && vfShown);
    await page.click('[data-flags-toggle]');
  } else check('About page carries no verify flags', vfCount === 0, `${vfCount} flags`);
  {
    // About: no person slots; the "People" band lists the practice roles from the team model.
    const about = await page.$eval('#people', (e) => ({ persons: e.querySelectorAll('.person-card').length, roles: e.querySelectorAll('.org-people__roles li').length }));
    check('About "People" lists the practice roles and no person slots', about.persons === 0 && about.roles === content('company').team.roles.length, JSON.stringify(about));
  }
  {
    // Insights are withdrawn (no author profiles): /insights/ and every article 301 to /case-studies/.
    const ins = await Promise.all(['/insights/', ...content('insights').map((a) => `/insights/${a.slug}/`)].map((u) => page.request.get(BASE + u, { maxRedirects: 0 })));
    check('/insights/ and every article redirect (301) to /case-studies/', ins.every((r) => r.status() === 301 && new URL(r.headers().location, BASE).pathname === '/case-studies/'), ins.map((r) => `${r.status()} ${r.headers().location || ''}`).join(', '));
  }
  // Stage deep link lands on the stage (other pages link to /how-we-work/#stage-NN)
  await page.goto(BASE + '/how-we-work/#stage-07');
  await page.waitForTimeout(400);
  check('Stage deep link scrolls to the stage', await page.$eval('#stage-07', (e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; }));
  // Blueprint drawings: SVG hidden from assistive tech, text equivalent present
  let bpOk = true; const bpPages = ['/what-we-do/campaign-operations/', '/what-we-do/omnichannel-strategy-orchestration/', '/what-we-do/omnichannel-activation/', '/what-we-do/marketing-operations/', '/ai/', '/eventops/'];
  for (const p of bpPages) {
    await page.goto(BASE + p);
    bpOk = bpOk && await page.$$eval('figure.bp:not(.bp--hero):not(.bp--schematic):not(.xp__sheet)', (fs) => fs.length > 0 && fs.every((f) => f.querySelector('svg')?.getAttribute('aria-hidden') === 'true' && (f.querySelector('.bp__text')?.textContent.trim().length || 0) > 40));
  }
  check('Every blueprint drawing has a text equivalent', bpOk, bpPages.join(', '));
  // Case filter
  await page.goto(BASE + '/case-studies/');
  const N = CASES.length;
  const onc = CASES.filter((k) => k.therapyArea === 'Oncology').length;
  await page.selectOption('#therapy', 'Oncology');
  const countText = await page.textContent('[data-results-count]');
  const visible = await page.$$eval('[data-results] .case-tile', (cs) => cs.filter((c) => !c.hidden).length);
  check('Case filter narrows results', countText.includes(`Showing ${onc} of ${N}`) && visible === onc && onc > 0, countText);
  check('Filter state is in the URL', page.url().includes('therapy=Oncology'));
  // The Industry select is hidden while every case has the same industry (case library review §3c.1).
  const industries = new Set(CASES.map((k) => k.industry));
  check('Industry filter shows only when cases span two or more industries', (await page.$('#industry')) ? industries.size > 1 : industries.size < 2, `${industries.size} industry value(s)`);
  await page.selectOption('#stage', 'Growth');
  const oncGrowth = CASES.filter((k) => k.therapyArea === 'Oncology' && k.stage === 'Growth').length;
  check('Empty state appears when nothing matches', oncGrowth === 0 && await page.isVisible('[data-empty]'));
  await page.click('[data-empty] [data-filter-reset]');
  check('Clear filters restores all', (await page.textContent('[data-results-count]')).includes(`all ${N}`));
  await page.goto(BASE + '/case-studies/?service=event-operations');
  const evN = CASES.filter((k) => k.services.includes('event-operations')).length;
  check('Shared filter URL is applied on load', (await page.textContent('[data-results-count]')).includes(`Showing ${evN} of ${N}`));
  {
    const opts = await page.$$eval('#service option', (o) => o.map((x) => x.value).filter(Boolean));
    check('Case filter offers only current services (no retired value)', !opts.some((v) => RETIRED.includes(v)) && opts.length > 0, opts.join(', '));
    const want = (slug) => CASES.filter((k) => k.services.includes(slug)).length;
    await page.selectOption('#service', 'lifecycle-optimization');
    const lc = await page.textContent('[data-results-count]');
    const lcVisible = await page.$$eval('[data-results] .case-tile', (cs) => cs.filter((c) => !c.hidden).length);
    check('Case filter by a new offering (Lifecycle Optimization)', lcVisible === want('lifecycle-optimization') && lc.includes(`Showing ${want('lifecycle-optimization')} of`) && page.url().includes('service=lifecycle-optimization'), lc);
    await page.goto(BASE + '/case-studies/?service=measurement-analytics');
    const old = await page.textContent('[data-results-count]');
    check('Old shared filter link with a retired service maps to its new offering', old.includes(`Showing ${want('omnichannel-strategy-orchestration')} of`) && (await page.inputValue('#service')) === 'omnichannel-strategy-orchestration', old);
  }
  // Every case card has a metric
  const cardsOk = await page.$$eval('.case-tile', (cs, n) => cs.length === n && cs.every((c) => c.querySelector('.case-tile__value')?.textContent.trim()), CASES.length);
  check('Every case card shows a headline metric', cardsOk);
  await ctx.close();
}
{
  // Contact form: validation, success, stored record with consent
  const { ctx, page } = await newPage(chrome, 'desktop');
  {
    const topics = await page.goto(BASE + '/contact/').then(() => page.$$eval('#expert-topic option', (r) => r.map((x) => x.value).filter(Boolean)));
    check('Contact topics are the eight offerings plus AI and other (no retired topic)', OFFERINGS.every((it) => topics.includes(it.slug)) && topics.includes('ai-cortex') && topics.includes('other') && !topics.some((t) => RETIRED.includes(t)), topics.join(', '));
    await page.goto(BASE + '/contact/?topic=media-planning-operations');
    check('Topic prefilled from URL', (await page.inputValue('#expert-topic')) === 'media-planning-operations');
  }
  await page.goto(BASE + '/contact/?topic=measurement-analytics');
  check('Old ?topic= value preselects the offering that replaced it', (await page.inputValue('#expert-topic')) === 'omnichannel-strategy-orchestration');
  await page.click('form[data-lead-form="expert"] button[type="submit"]');
  check('Empty submit shows error summary', await page.isVisible('form[data-lead-form="expert"] .form__summary'));
  check('Error summary receives focus', await page.evaluate(() => document.activeElement?.classList.contains('form__summary')));
  check('Fields are marked aria-invalid', (await page.getAttribute('#expert-email', 'aria-invalid')) === 'true');
  await page.fill('#expert-fullName', 'Test Buyer');
  await page.fill('#expert-email', 'test.buyer@gmail.com');
  await page.fill('#expert-company', 'Example Pharma');
  await page.selectOption('#expert-role', 'vp-plus');
  await page.check('#expert-privacy');
  await backdate(page);
  await page.click('form[data-lead-form="expert"] button[type="submit"]');
  await page.waitForSelector('#expert-email-err:not(:empty)');
  check('Server rejects free email with a clear message', /work email/.test(await page.textContent('#expert-email-err')));
  await page.fill('#expert-email', 'test.buyer@examplepharma.com');
  await page.fill('#expert-message', 'Mature oncology brand, US, field reassigned to launch.');
  check('Contact form has no "Remember my details" box (contact simplification; the download dialog keeps it)', (await page.$$('#expert-remember, form[data-lead-form="expert"] [data-remember]')).length === 0);
  await page.click('form[data-lead-form="expert"] button[type="submit"]');
  await page.waitForSelector('form[data-lead-form="expert"] .form__success:not([hidden])');
  const ref = await page.textContent('form[data-lead-form="expert"] [data-ref]');
  check('Contact form success state with reference', /^IND-/.test(ref), ref);
  const lead = leads().find((l) => l.reference === ref);
  check('Lead stored with route, grade and consent version', lead && lead.route === 'practice:omnichannel-strategy-orchestration' && lead.practiceGroup === 'strategy-activation' && lead.consent.privacy.given && /^\d{4}-\d{2}-v\d+$/.test(lead.consent.privacy.version) && lead.grade === 'A', lead ? `${lead.route} ${lead.practiceGroup} grade ${lead.grade}` : 'missing');
  check('Browser form solved the proof-of-work bot check (lead verified, not flagged)', lead && lead.spam.verified === true && lead.spam.suspect === false, lead ? JSON.stringify(lead.spam) : 'missing');
  // The /rfp/ CTA presets the topic. (Progressive profiling is checked after the download gate, which keeps the remember box.)
  await page.goto(BASE + '/contact/?topic=rfp');
  check('/rfp/ CTA presets the topic ("RFP or vendor evaluation")', (await page.inputValue('form[data-lead-form="expert"] select[name="topic"]')) === 'rfp');
  {
    // API: an old topic value is still accepted (CRM and old forms) and lands in the new queue.
    const r = await page.request.post(BASE + '/api/leads', { data: { formType: 'expert', fullName: 'Alias Buyer', email: 'alias@examplepharma.com', company: 'Example', role: 'manager', topic: 'field-virtual-engagement', privacy: 'on', privacyVersion: CONSENT_V, fillMs: 9000, pow: await powToken(page) }, headers: { Accept: 'application/json' } });
    const l = leads().at(-1);
    check('Retired topic value accepted by the API and routed to its new offering', r.status() === 200 && l.route === 'practice:omnichannel-activation' && l.data.legacy?.topic === 'field-virtual-engagement', l ? `${l.route} ${JSON.stringify(l.data.legacy)}` : '');
  }
  // Download gate (offered on the case-study library and case pages)
  await page.goto(BASE + '/case-studies/');
  await page.click('[data-download-gate="case-study-compendium"]');
  check('Download gate dialog opens', await page.isVisible('#download-dialog'));
  await page.fill('#dl-email', 'test.buyer@examplepharma.com');
  await page.fill('#dl-company', 'Example Pharma');
  await page.check('#dl-remember');   // progressive profiling needs explicit consent to remember
  await page.check('#dl-privacy');
  await backdate(page, '#download-dialog');
  await page.click('#download-dialog button[type="submit"]');
  // Email gate (final round B1): the signed link is emailed (outbox row), never returned to the browser.
  await page.waitForSelector('#download-dialog .form__success:not([hidden])');
  check('Download gate does not reveal the link in the page', await page.isHidden('#download-dialog .download-ready'));
  const dlRef = await page.textContent('#download-dialog [data-ref]');
  const mail = (leadRepo ||= openDb({ dataDir: DATA })).outbox.list(500).find((o) => o.kind === 'download_link' && o.ref === dlRef);
  check('Download link emailed to the submitted address (outbox)', !!mail && /@/.test(mail.to_addr || ''), mail ? mail.status : 'missing');
  const mailed = new URL(/https?:\/\/\S+\/api\/download\/\S+/.exec(mail?.body || '')?.[0] || 'http://x/none');
  const href = mailed.pathname + mailed.search;
  const pdf = await page.request.get(BASE + href);
  check('Gated download returns a PDF via signed link', pdf.status() === 200 && pdf.headers()['content-type'] === 'application/pdf' && (await pdf.body()).subarray(0, 5).toString() === '%PDF-', href.slice(0, 60));
  const bad = await page.request.get(BASE + href.replace(/sig=[^&]+/, 'sig=bad'));
  check('Tampered download link is rejected', bad.status() === 403);
  // Progressive profiling on the next visit: the remembered details are hidden on the contact form too.
  await page.goto(BASE + '/contact/');
  check('Progressive profiling hides known fields', await page.isVisible('form[data-lead-form="expert"] .form__known') && !(await page.isVisible('#expert-email')));
  const rfpHtml = await (await page.request.get(BASE + '/rfp/')).text();
  const trustHtml = await (await page.request.get(BASE + '/trust/')).text();
  const contactHtml = await (await page.request.get(BASE + '/contact/')).text();
  // Owner decision (13 Oct 2026): no vendor pack, no RFP desk or RFP form, no response-time promise, no document requests.
  check('/rfp/ has no vendor pack, RFP desk, RFP form or response-time promise, and one CTA to the contact form', !/id="downloads"|id="rfp-form"|Vendor pack|RFP desk|data-lead-form="rfp"|first response|data-download-gate|In preparation|On request/i.test(rfpHtml) && /href="\/contact\/\?topic=rfp"[^>]*data-contact-src="rfp"/.test(rfpHtml));
  check('/trust/ and /contact/ offer no document request or RFP desk', !/security-request|data-lead-form="security"|Request (security )?document/i.test(trustHtml) && !/RFP desk|#rfp-form/.test(contactHtml));
  await ctx.close();
}
{
  // Server-side defences
  const { ctx, page } = await newPage(chrome, 'desktop');
  const before = leads().length;
  const hp = await page.request.post(BASE + '/api/leads', { data: { formType: 'expert', website: 'spam.example', email: 'a@b.com' }, headers: { Accept: 'application/json' } });
  check('Honeypot submission is accepted silently but not stored', hp.status() === 200 && leads().length === before);
  const fast = await page.request.post(BASE + '/api/leads', { data: { formType: 'subscribe', email: 'x@examplepharma.com', marketing: 'on', fillMs: 300 }, headers: { Accept: 'application/json' } });
  const flagged = leads().at(-1);
  check('Too-fast submission is kept but flagged for review (never silently lost)', fast.status() === 200 && leads().length === before + 1 && flagged.spam.suspect === true && flagged.route.startsWith('review:'));
  const xss = await page.request.post(BASE + '/api/leads', { data: { formType: 'expert', fullName: '<img src=x onerror=alert(1)>', email: 'sec@examplepharma.com', company: 'Example', role: 'manager', topic: 'other', privacy: 'on', privacyVersion: CONSENT_V, fillMs: 9000 }, headers: { Accept: 'application/json' } });
  const admin = await adminRequest(page);
  const inbox = await admin.get(BASE + '/admin/leads?q=' + encodeURIComponent('sec@examplepharma.com'));
  const inboxHtml = await inbox.text();
  check('Script injection in a lead is escaped in the admin lead inbox', xss.status() === 200 && inbox.status() === 200 && !inboxHtml.includes('<img src=x') && inboxHtml.includes('&lt;img src=x'));
  const csv = await admin.get(BASE + '/admin/leads.csv?form=subscribe');
  const csvText = await csv.text();
  check('Admin CSV export lists leads (filtered by form)', csv.status() === 200 && csvText.includes('x@examplepharma.com') && !csvText.includes('sec@examplepharma.com'));
  check('Old local inbox is retired (404)', (await page.request.get(BASE + '/__local/leads')).status() === 404);
  const big = await page.request.post(BASE + '/api/leads', { data: { formType: 'expert', message: 'x'.repeat(40000) }, headers: { Accept: 'application/json' } });
  check('Oversized payload rejected (413)', big.status() === 413);
  const noJs = await page.request.post(BASE + '/api/leads', { form: { formType: 'subscribe', email: 'nojs@examplepharma.com', marketing: 'on', renderedAt: String(Date.now() - 9000) }, maxRedirects: 0 });
  check('Form works without JavaScript (303 to thank-you page)', noJs.status() === 303 && noJs.headers().location === '/thanks/');
  const evBad = await page.request.post(BASE + '/api/events', { data: { events: [{ event: 'evil', x: 1 }, { event: 'page_view', page: '/' }] } });
  check('Analytics collector drops unknown events', evBad.status() === 204 && !events().some((e) => e.event === 'evil'));
  const legacy = await page.request.get(BASE + '/case-study-indegene-revitalizes-sales-for-a-mature-rls-drug.html', { maxRedirects: 0 });
  check('Legacy case-study URL 301s to new URL', legacy.status() === 301 && legacy.headers().location === '/case-studies/restless-legs-syndrome-mature-brand/');
  // Path-handling regressions found in review.
  const p1 = await page.request.get(BASE + '/%5C_private%5Cdownloads%5Ccase-study-compendium.pdf', { maxRedirects: 0 });
  const p2 = await page.request.get(BASE + '/%2Fsolutions', { maxRedirects: 0 });
  const p3 = await page.request.get(BASE + '/private/downloads/case-study-compendium.pdf', { maxRedirects: 0 });
  const p4 = await page.request.get(BASE + '/%E0%A4%A', { maxRedirects: 0 });
  check('Backslash, double-slash and private paths are refused (no off-site redirect)', p1.status() === 404 && p2.status() === 404 && !p2.headers().location && p3.status() === 404 && p4.status() === 400, `${p1.status()} ${p2.status()} ${p3.status()} ${p4.status()}`);
  {
    const want = {
      '/what-we-do/audience-journey-strategy/': '/what-we-do/omnichannel-strategy-orchestration/',
      '/what-we-do/measurement-analytics/': '/what-we-do/omnichannel-strategy-orchestration/#measurement',
      '/what-we-do/content-mlr-operations/': '/what-we-do/campaign-operations/#content-review',
      '/what-we-do/field-virtual-engagement/': '/what-we-do/omnichannel-activation/#field',
      '/what-we-do/platform-integration-automation/': '/what-we-do/marketing-operations/',
    };
    const bad = [];
    for (const [from, to] of Object.entries(want)) {
      const r = await page.request.get(BASE + from, { maxRedirects: 0 });
      if (r.status() !== 301 || r.headers().location !== to) { bad.push(`${from} -> ${r.status()} ${r.headers().location}`); continue; }
      // The target renders and, where the redirect names a section, that section exists.
      const [path, frag] = to.split('#');
      const t = await page.request.get(BASE + path);
      if (t.status() !== 200 || (frag && !(await t.text()).includes(`id="${frag}"`))) bad.push(`${to} (${t.status()}${frag ? ', anchor' : ''})`);
    }
    check('The five retired service URLs return 301 to their new homes (sections exist)', bad.length === 0, bad.join('; '));
    const slashless = await page.request.get(BASE + '/what-we-do/content-mlr-operations', { maxRedirects: 0 });
    const withQuery = await page.request.get(BASE + '/what-we-do/measurement-analytics/?utm_source=x', { maxRedirects: 0 });
    check('Retired URLs redirect without a trailing slash and keep the query string before the fragment', slashless.status() === 301 && slashless.headers().location === want['/what-we-do/content-mlr-operations/'] && withQuery.headers().location === '/what-we-do/omnichannel-strategy-orchestration/?utm_source=x#measurement', `${slashless.headers().location} | ${withQuery.headers().location}`);
    const oldSite = await page.request.get(BASE + '/measurement.html', { maxRedirects: 0 });
    check('Old source-site pages redirect to the offering, not to a retired page', oldSite.status() === 301 && oldSite.headers().location === REDIRECTS['/measurement.html'] && !Object.values(REDIRECTS).some((t) => RETIRED.some((r) => t.includes(r))));
    // Old …/index.html and upper-case legacy URLs resolve in a single hop (QA D9).
    const idx = await page.request.get(BASE + '/what-we-do/measurement-analytics/index.html', { maxRedirects: 0 });
    const upper = await page.request.get(BASE + '/WHAT-WE-DO/MEASUREMENT-ANALYTICS/', { maxRedirects: 0 });
    const upperHtml = await page.request.get(BASE + '/Measurement.html', { maxRedirects: 0 });
    check('Old …/index.html and upper-case legacy URLs redirect to the final page in one hop', [idx, upper].every((r) => r.status() === 301 && r.headers().location === want['/what-we-do/measurement-analytics/']) && upperHtml.status() === 301 && upperHtml.headers().location === REDIRECTS['/measurement.html'], `${idx.status()} ${idx.headers().location} | ${upper.status()} ${upper.headers().location} | ${upperHtml.status()}`);
    // Followed in a real browser, the fragment lands on the section.
    await page.goto(BASE + '/what-we-do/field-virtual-engagement/');
    check('A followed fragment redirect lands on its section', new URL(page.url()).pathname === '/what-we-do/omnichannel-activation/' && new URL(page.url()).hash === '#field', page.url());
  }
  // Case library (8 Oct 2026): retired case URLs 301 straight to a live page; featured proof per offering.
  {
    const bad = [];
    for (const [slug, to] of Object.entries(RETIRED_CASES)) {
      const r = await page.request.get(`${BASE}/case-studies/${slug}/`, { maxRedirects: 0 });
      if (r.status() !== 301 || r.headers().location !== to) { bad.push(`${slug} -> ${r.status()} ${r.headers().location}`); continue; }
      const t2 = await page.request.get(BASE + to, { maxRedirects: 0 });
      if (t2.status() !== 200) bad.push(`${to} -> ${t2.status()} (chain or missing)`);
    }
    check('Retired case URLs return 301 to a live page in one hop', bad.length === 0, bad.join('; '));
    const seen = []; const fbad = [];
    for (const s of content('services').filter((x) => x.slug !== 'event-operations')) { // EventOps lives at /eventops/ (checked below)
      const f = s.proof?.featured;
      const h = await (await page.request.get(`${BASE}/what-we-do/${s.slug}/`)).text();
      const m = h.match(/class="card svp__feat" data-case="([^"]+)"/);
      if (!f) { if (m) fbad.push(`${s.slug}: unexpected featured ${m[1]}`); if (!h.includes('No published program yet')) fbad.push(`${s.slug}: no proof and no placeholder`); continue; }
      if (!m || m[1] !== f) { fbad.push(`${s.slug}: featured ${m && m[1]} != ${f}`); continue; }
      if (!CASES.some((k) => k.slug === f)) fbad.push(`${s.slug}: ${f} is not a case`);
      const cp = await page.request.get(`${BASE}/case-studies/${f}/`);
      if (cp.status() !== 200) fbad.push(`${f} -> ${cp.status()}`);
      seen.push(f);
    }
    check('Each offering page shows its featured case, which exists and is unique', fbad.length === 0 && new Set(seen).size === seen.length, fbad.join('; ') || seen.join(', '));
    const evF = content('eventops').featured.featured;
    const ev = await (await page.request.get(BASE + '/eventops/')).text();
    const ais = await (await page.request.get(BASE + '/what-we-do/ai-search-optimization/')).text();
    check('EventOps features its event case and AI Search says it has no published program yet', evF === 'integrated-hcp-event-framework' && !seen.includes(evF) && ev.includes(`data-case="${evF}"`) && ais.includes('No published program yet'));
    // Parent alignment (12 Oct 2026): every case adapted from indegene.com shows its source link.
    const srcBad = [];
    for (const k of CASES.filter((x) => x.sourceFile || x.parentUrl)) {
      if (!k.parentUrl) { srcBad.push(`${k.slug}: no parentUrl`); continue; }
      const h = await (await page.request.get(`${BASE}/case-studies/${k.slug}/`)).text();
      const m = h.match(/<p class="case-source" data-case-source>[\s\S]*?<a href="([^"]+)" rel="noopener"[^>]*>Source: Indegene case study/);
      if (!m || m[1] !== k.parentUrl) srcBad.push(`${k.slug}: ${m ? m[1] : 'no source link'}`);
    }
    check('Every adapted case page links its indegene.com source case', srcBad.length === 0, srcBad.join('; ') || `${CASES.filter((x) => x.parentUrl).length} cases`);
    const cs = await (await page.request.get(BASE + '/case-studies/segment-led-hcp-journeys/')).text();
    check('New case pages render challenge, approach, what we delivered and impact', ['The challenge', 'Our approach', 'What we delivered', 'Impact'].every((x) => cs.includes(`>${x}</h2>`)) && cs.includes('trademarks of their respective owners'));
  }
  const pa = await page.request.get(BASE + '/partner-access.html', { maxRedirects: 0 });
  check('Old partner-access URL redirects', pa.status() === 301 && pa.headers().location === '/partner-access/');
  {
    // Partner portal sign-in (wave 2): a real form on the static page, posting to the partner service.
    await page.goto(BASE + '/partner-access/');
    const form = await page.$eval('form[data-partner-signin]', (f) => ({ action: f.getAttribute('action'), method: f.getAttribute('method'), user: !!f.querySelector('label[for="pa-username"]') && f.querySelector('#pa-username').autocomplete === 'username', pass: !!f.querySelector('label[for="pa-password"]') && f.querySelector('#pa-password').type === 'password' }));
    check('Partner access page has a labelled sign-in form posting to /partner/login', form.action === '/partner/login' && form.method === 'post' && form.user && form.pass);
    check('Partner access page keeps the Request access link', (await page.$$eval('a', (as) => as.map((a) => a.getAttribute('href')))).includes('/contact/?topic=partner-access'));
    await page.fill('#pa-username', 'nobody'); await page.fill('#pa-password', 'wrong password');
    await page.click('form[data-partner-signin] button[type="submit"]');
    await page.waitForURL('**/partner/login');   // the form posts after its proof of work (forms.js)
    check('Failed partner sign-in shows one generic error on the private sign-in page', new URL(page.url()).pathname === '/partner/login' && /Sign-in failed/.test(await page.textContent('main')));
    const anon = await page.request.get(BASE + '/partner/', { maxRedirects: 0 });
    check('Partner resources need a partner session', anon.status() === 303 && anon.headers().location === '/partner/login' && anon.headers()['cache-control'] === 'no-store');
  }
  const hdr = await page.request.get(BASE + '/');
  check('Security headers present (CSP, nosniff, frame)', hdr.headers()['content-security-policy']?.includes("script-src 'self'") && hdr.headers()['x-content-type-options'] === 'nosniff' && hdr.headers()['x-frame-options'] === 'DENY');
  await ctx.close();
}
{
  const http = await import('node:http');
  await new Promise((resolve) => { const r = http.request({ host: '127.0.0.1', port: PORT, path: '/', headers: { Host: 'a:b:c' } }, (res) => { res.resume(); res.on('end', resolve); }); r.on('error', resolve); r.end(); });
  const alive = await fetch(BASE + '/').then((r) => r.status).catch(() => 0);
  check('Malformed Host header does not crash the server', alive === 200);
}
{
  // Rate limit on a separate server with a low limit
  const rl = await startServer(0, { LEADS_RATE_MAX: '2' });
  const { ctx, page } = await newPage(chrome, 'desktop');
  const codes = [];
  for (let i = 0; i < 3; i++) codes.push((await page.request.post(`${rl.base}/api/leads`, { data: { formType: 'subscribe' }, headers: { Accept: 'application/json' } })).status());
  check('Lead endpoint rate-limits repeated submissions (429)', codes[2] === 429, codes.join(','));
  await ctx.close();
  rl.kill();
}
{
  // Mobile journeys
  const { ctx, page } = await newPage(chrome, 'mobile');
  await page.goto(BASE + '/');
  await page.click('.menu-btn');
  check('Mobile menu opens', await page.isVisible('#drawer'));
  await page.click('#drawer summary:has-text("What we do")');
  check('Mobile menu shows a description under each section', await page.isVisible('#drawer .drawer__desc'));
  {
    const groups = await page.$$eval('#drawer .drawer__group', (g) => g.map((x) => x.textContent.trim()));
    const links = await page.$$eval('#drawer details:first-of-type .drawer__sub a', (a) => a.map((x) => x.getAttribute('href')));
    check('Mobile menu lists the four offer groups, eight offerings and "All services"', groups.length === OFFER.groups.length && OFFER.groups.every((g, i) => groups[i].includes(g.short)) && OFFERINGS.every((it) => links.includes(it.href)) && links.includes('/what-we-do/') && !links.some((h) => RETIRED.some((r) => h.includes(r))), groups.join(' | '));
  }
  await page.click('#drawer a[href="/what-we-do/campaign-operations/"]');
  await page.waitForURL('**/what-we-do/campaign-operations/');
  check('Mobile menu navigates to a service page', page.url().endsWith('/what-we-do/campaign-operations/'));
  await page.mouse.wheel(0, 1600); await page.waitForTimeout(400);
  check('Sticky mobile CTA appears after scrolling', await page.$eval('[data-sticky-cta]', (e) => e.classList.contains('is-visible')));
  // Sticky and drawer CTAs carry the page context to /contact/ (QA D3).
  {
    // Final round (re-audit 04 gap 4): the URL carries only the topic; src is a data-contact-src attribute.
    const sticky = await page.$eval('[data-sticky-cta] a', (a) => a.getAttribute('href'));
    const stickySrc = await page.$eval('[data-sticky-cta] a', (a) => a.getAttribute('data-contact-src'));
    const drawerCta = await page.$eval('#drawer .drawer__foot a', (a) => a.getAttribute('href'));
    const q = new URL(sticky, BASE).searchParams;
    check('Sticky and drawer CTAs on an offering page pass the topic in the URL and src as a data attribute (QA D3)', q.get('topic') === 'campaign-operations' && !q.has('src') && /^[a-z0-9-]+$/.test(stickySrc || '') && drawerCta === sticky, `${sticky} src=${stickySrc}`);
    await page.goto(BASE + sticky);
    check('Following the sticky CTA preselects the topic on /contact/', (await page.inputValue('#expert-topic')) === 'campaign-operations');
  }
  // Below 64em every offer group is open and stacked; titles are headings, not buttons.
  {
    await page.goto(BASE + '/what-we-do/');
    await page.waitForSelector('[data-offer][data-offer-ready]');
    const m = await page.evaluate(() => ({
      mode: document.querySelector('[data-offer]').getAttribute('data-offer-mode'),
      open: [...document.querySelectorAll('[data-offer] .offer__item')].map((it) => !it.querySelector('.offer__panel').hidden && it.querySelector('.offer__panel').getBoundingClientRect().height > 0),
      buttons: document.querySelectorAll('[data-offer] button.offer__trigger, [data-offer] [aria-disabled]').length,
    }));
    check('Offer panels at 390: every group open and stacked, titles are plain headings', m.mode === 'stack' && m.open.length === OFFER.groups.length && m.open.every(Boolean) && m.buttons === 0, JSON.stringify(m));
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await page.waitForTimeout(900);
    const hiddenCards = await page.$$eval('[data-offer] .offer-card', (cs) => cs.filter((c) => getComputedStyle(c).opacity !== '1').length);
    check('Offer cards at 390 end fully visible after scrolling past them', hiddenCards === 0, `${hiddenCards} not visible`);
  }
  await page.goto(BASE + '/contact/');
  await page.fill('#expert-fullName', 'Mobile Tester'); await page.fill('#expert-email', 'mobile@examplepharma.com'); await page.fill('#expert-company', 'Example Bio');
  await page.selectOption('#expert-role', 'director'); await page.selectOption('#expert-topic', 'event-operations'); await page.check('#expert-privacy');
  await backdate(page);
  await page.click('form[data-lead-form="expert"] button[type="submit"]');
  await page.waitForSelector('form[data-lead-form="expert"] .form__success:not([hidden])');
  check('Contact form submits on mobile', true);
  await ctx.close();
}
{
  // Reduced motion: no scroll animation, finished state visible
  const ctx = await chrome.newContext({ viewport: VIEWPORTS.desktop, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(BASE + '/how-we-work/');
  const still = await page.evaluate(() => [...document.querySelectorAll('[data-xp] .hw-svg *')].every((e) => getComputedStyle(e).animationName === 'none'));
  const cardsVisible = await page.$$eval('[data-xp] .hw-part', (a) => a.length > 0 && a.every((e) => getComputedStyle(e).opacity === '1' && !e.getAttribute('style')));
  check('Reduced motion: lifecycle shown complete without animation', still && cardsVisible);
  // Internal terms: checked on every crawled page (see the crawl section).
  await ctx.close();
}
{
  // WCAG 2.4.11 (UX P1-1): with the consent banner showing, the last footer controls can be focused
  // without being hidden behind it, at desktop and mobile widths.
  for (const vp of ['desktop', 'mobile']) {
    const { ctx, page } = await newPage(chrome, vp, { consent: null });
    await page.goto(BASE + '/what-we-do/');
    const bad = [];
    for (const sel of ['.footer__legal li:last-child button', '.footer__legal li:nth-last-child(2) a']) {
      await page.focus(sel);
      await page.waitForTimeout(1300);
      const ov = await page.evaluate((s) => { const a = document.querySelector(s).getBoundingClientRect(); const c = document.querySelector('[data-consent] .consent__inner').getBoundingClientRect(); return Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top)); }, sel);
      if (ov > 0) bad.push(`${sel} ${Math.round(ov)}px`);
    }
    const stickyHidden = vp === 'desktop' || (await page.$eval('[data-sticky-cta]', (e) => getComputedStyle(e).visibility === 'hidden'));
    check(`Consent banner does not obscure the last footer links on focus (${vp})`, bad.length === 0, bad.join('; '));
    if (vp === 'mobile') check('Sticky CTA stays hidden while the consent banner shows (QA D8)', stickyHidden);
    await ctx.close();
  }
}
await chrome.close();

// ------------------------------------------------------------------ Edge smoke
{
  const edge = await chromium.launch({ executablePath: BROWSERS.edge, headless: true });
  const { ctx, page } = await newPage(edge, 'desktop');
  let ok = true;
  for (const p of ['/', '/what-we-do/', '/eventops/', '/ai/', '/who-we-serve/', '/how-we-work/', '/case-studies/', '/case-studies/urology-whitespace-primary-care/', '/rfp/', '/contact/']) {
    const r = await page.goto(BASE + p); ok = ok && r.status() === 200;
  }
  check('Edge: key pages load', ok);
  await page.goto(BASE + '/case-studies/');
  await page.selectOption('#stage', 'Launch');
  check('Edge: case filter works', (await page.textContent('[data-results-count]')).includes(`Showing ${CASES.filter((k) => k.stage === 'Launch').length} of ${CASES.length}`));
  await page.goto(BASE + '/contact/');
  await page.fill('#expert-fullName', 'Edge Tester'); await page.fill('#expert-email', 'edge@examplepharma.com'); await page.fill('#expert-company', 'Example Pharma');
  await page.selectOption('#expert-role', 'manager'); await page.selectOption('#expert-topic', 'ai-cortex'); await page.check('#expert-privacy');
  await backdate(page);
  await page.click('form[data-lead-form="expert"] button[type="submit"]');
  await page.waitForSelector('form[data-lead-form="expert"] .form__success:not([hidden])');
  check('Edge: contact form submits', true);
  await ctx.close();
  await edge.close();
}

// No client or brand name from the case library appears anywhere in the built site.
{
  const hits = [];
  const walk = (d) => readdirSync(d, { withFileTypes: true }).forEach((e) => {
    const p = join(d, e.name);
    if (e.isDirectory()) return walk(p);
    if (!/\.(html|xml|txt|json|js|css)$/.test(e.name) && !['_redirects', '_headers'].includes(e.name)) return;
    const txt = readFileSync(p, 'utf8');
    for (const [name, re] of CLIENT_DENYLIST) if (re.test(txt)) hits.push(`${name} in ${p.slice(ROOT.length + 1)}`);
  });
  walk(join(ROOT, SITE_DIR));
  check('No case-library client or brand name appears in the built site', hits.length === 0, hits.slice(0, 8).join('; '));
}
// The old code name "oco" never appears in a built file or folder name, or in any URL the site emits
// (links, assets, canonical, sitemap, structured data, CSS url()). The practice is OMMO.
{
  const OLD = /(?<![a-z])oco(?![a-z])/i;
  const URL_RES = [/(?:href|src|srcset|action|content|poster|data-[a-z-]+)\s*=\s*["'][^"']*\boco\b[^"']*["']/gi, /url\(\s*["']?[^)"']*\boco\b[^)]*\)/gi, /https?:\/\/[^\s"'<>]*\boco\b[^\s"'<>]*/gi, /<loc>[^<]*\boco\b[^<]*<\/loc>/gi];
  const names = [];
  const urls = [];
  const walk = (d) => readdirSync(d, { withFileTypes: true }).forEach((e) => {
    const p = join(d, e.name);
    const rel = p.slice(join(ROOT, SITE_DIR).length + 1).replace(/\\/g, '/');
    if (OLD.test(e.name)) names.push(rel);
    if (e.isDirectory()) return walk(p);
    if (!/\.(html|xml|txt|json|js|css|webmanifest)$/.test(e.name) && !['_redirects', '_headers'].includes(e.name)) return;
    const txt = readFileSync(p, 'utf8');
    for (const re of URL_RES) for (const m of txt.matchAll(re)) urls.push(`${m[0].slice(0, 80)} in ${rel}`);
  });
  walk(join(ROOT, SITE_DIR));
  check('No built file or folder name contains "oco"', names.length === 0, names.slice(0, 8).join('; '));
  check('No URL in the built site contains "oco" (links, assets, canonical, sitemap, JSON-LD, CSS)', urls.length === 0, urls.slice(0, 8).join('; '));
}
{
  const featured = content('services').map((x) => x.proof?.featured).filter(Boolean);
  const dup = featured.filter((f, i) => featured.indexOf(f) !== i);
  check('No featured case repeats across offerings', dup.length === 0, dup.join(', '));
}
check('No JavaScript console errors or CSP violations', results.console.filter((c) => !c.text.includes('422') && !(c.text.includes('401') && c.url.includes('/partner/login'))).length === 0, results.console.filter((c) => !c.text.includes('422') && !(c.text.includes('401') && c.url.includes('/partner/login'))).slice(0, 5).map((c) => `${c.url} ${c.text}`).join('; '));
// The only intended failure is the 422 from the free-email rejection test.
const unexpected = results.requests.filter((r) => !(r.status === 422 && r.url.endsWith('/api/leads')) && !(r.status === 401 && r.url.endsWith('/partner/login')));
check('No failed requests (4xx/5xx) except intended', unexpected.length === 0, unexpected.slice(0, 5).map((r) => `${r.status} ${r.url}`).join('; '));

server.kill();

// ------------------------------------------------------------------ report
const passed = results.checks.filter((c) => c.ok).length;
const slow = [...results.pages].sort((a, b) => b.ms - a.ms).slice(0, 5);
const axeSummary = Object.values(results.axe.reduce((m, v) => { (m[v.id] ||= { id: v.id, impact: v.impact, help: v.help, pages: new Set() }).pages.add(`${v.path} (${v.vp})`); return m; }, {}));
const md = [
  '# QA report', '', `Generated by \`tests/qa.mjs\` on ${new Date().toISOString()} against \`${SITE_DIR}/\`. Browsers: Chrome (desktop 1440, tablet 834, mobile 390) and Edge (desktop).`, '',
  `**${passed} / ${results.checks.length} checks passed.**`, '',
  '| Result | Check | Detail |', '|---|---|---|',
  ...results.checks.map((c) => `| ${c.ok ? 'PASS' : '**FAIL**'} | ${c.name} | ${String(c.detail).replace(/\|/g, '/')} |`), '',
  '## Accessibility (axe-core, WCAG 2.2 A/AA + best practice)', '',
  axeSummary.length ? ['| Rule | Impact | Description | Pages |', '|---|---|---|---|', ...axeSummary.map((a) => `| ${a.id} | ${a.impact} | ${a.help} | ${[...a.pages].slice(0, 4).join(', ')}${a.pages.size > 4 ? ` +${a.pages.size - 4}` : ''} |`)].join('\n') : 'No violations found.', '',
  '## Page load (local server, desktop, includes navigation)', '',
  `Pages crawled: ${results.pages.length}. Median load: ${results.pages.map((p) => p.ms).sort((a, b) => a - b)[Math.floor(results.pages.length / 2)]} ms. Slowest: ${slow.map((s) => `${s.path} ${s.ms} ms`).join(', ')}.`, '',
  '## Screenshots', '', 'Desktop and mobile full-page screenshots of key templates are in `qa-artifacts/`.',
].join('\n');
mkdirSync(dirname(REPORT), { recursive: true });
writeFileSync(REPORT, md + '\n');
console.log(`\n${passed}/${results.checks.length} checks passed. Report: ${REPORT.slice(ROOT.length + 1)}`);
process.exit(passed === results.checks.length ? 0 : 1);
