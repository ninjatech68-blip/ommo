// Unit tests for pure logic. Run: node --test tests/unit.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { html, raw, escape, jsonLd } from '../src/lib/html.mjs';
import { validateSubmission, FORMS, SOLUTION_OPTIONS, LEGACY_TOPIC_ALIASES, resolveTopic } from '../src/lib/form-schema.mjs';
import { qualify, route, nurture, sourcePath, signDownload, verifyDownload, practiceGroup, PRACTICE_GROUPS } from '../server/leads.mjs';
import { createServer, request } from 'node:http';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createHandler, clientIp, crossSiteBlocked, sanitizeEvents, parseBody, findRedirect, redirectLocation } from '../server/server.mjs';
import { mockVerifier } from '../server/leads.mjs';
import { pageTitle, metaDescription, menus, offerings, contactHref, contactContext } from '../src/templates/layout.mjs';
import { readFileSync } from 'node:fs';
import { loadContent } from '../src/lib/content.mjs';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { hashPassword, verifyPassword, passwordProblems, generatePassword, createSessions, csrfValid, attemptLogin, createLimiter, LOCK_AFTER, LOCK_MS } from '../server/auth.mjs';
import { openDb } from '../server/db.mjs';
import { validateCase, parseCaseForm, findCaseRefs, publicCases } from '../server/case-schema.mjs';
import { checkDocs, exportDocs, createPublisher } from '../server/publish.mjs';
import { ownerFor } from '../server/crm-adapter.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

test('html escapes interpolations by default', () => {
  assert.equal(String(html`<p>${'<script>"x"</script>'}</p>`), '<p>&lt;script&gt;&quot;x&quot;&lt;/script&gt;</p>');
  assert.equal(String(html`<p>${raw('<b>ok</b>')}</p>`), '<p><b>ok</b></p>');
  assert.equal(escape("a'b"), 'a&#39;b');
});

test('jsonLd cannot close its script tag', () => {
  assert.ok(!String(jsonLd({ x: '</script><script>alert(1)</script>' })).includes('</script>'));
});

test('validation: required, email, free email, options, consent', () => {
  const base = { fullName: 'Jo Buyer', email: 'jo@pharma.example', company: 'Pharma Co', role: 'director', topic: 'campaign-operations', privacy: 'on' };
  assert.equal(validateSubmission('expert', base).ok, true);
  assert.ok(validateSubmission('expert', { ...base, email: 'jo@gmail.com' }).errors.email);
  assert.ok(validateSubmission('expert', { ...base, email: 'not-an-email' }).errors.email);
  assert.ok(validateSubmission('expert', { ...base, topic: 'made-up' }).errors.topic);
  assert.ok(validateSubmission('expert', { ...base, privacy: undefined }).errors.privacy);
  assert.ok(validateSubmission('expert', { ...base, message: 'x'.repeat(2001) }).errors.message);
  assert.ok(validateSubmission('nope', base).errors.form);
});

test('validation drops unknown fields and filters checkbox values', () => {
  const r = validateSubmission('rfp', { fullName: 'Jo Buyer', email: 'jo@pharma.example', company: 'Pharma Co', role: 'procurement', rfpStage: 'rfp-issued', timeline: '1-3', scope: ['campaign-operations', 'evil'], privacy: 'on', __proto__: { polluted: true }, isAdmin: true });
  assert.equal(r.ok, true);
  assert.deepEqual(r.data.scope, ['campaign-operations']);
  assert.equal(r.data.isAdmin, undefined);
  assert.equal({}.polluted, undefined);
});

test('qualification and routing', () => {
  assert.equal(qualify('rfp', { role: 'vp-plus', timeline: 'lt1', rfpStage: 'rfp-issued', email: 'a@pharma.example' }).grade, 'A');
  assert.equal(qualify('subscribe', { email: 'a@gmail.com' }).grade, 'C');
  // RFP desk retired: an RFP enquiry from an older page goes to the practice of its first scope item; legacy 'rfp-desk' records keep a practice owner.
  assert.equal(route('rfp', {}), 'practice:general');
  assert.equal(route('rfp', { scope: ['campaign-operations', 'ai-cortex'] }), 'practice:campaign-operations');
  assert.match(ownerFor({ route: 'rfp-desk', offerGroup: 'operations,ai' }), /Campaign & Event Operations/);
  assert.match(ownerFor({ route: 'review:rfp-desk', practiceGroup: null, offerGroup: null }), /^marketing-ops|practice lead for topic/);
  assert.equal(route('expert', { topic: 'prove-omnichannel-roi' }), 'practice:prove-omnichannel-roi');
  // Downloads are fulfilment only; nurture needs the explicit marketing opt-in.
  assert.equal(route('download', { asset: 'case-study-compendium' }), 'download:case-study-compendium');
  assert.equal(nurture('download', { marketing: false }), false);
  assert.equal(nurture('download', { marketing: true }), true);
  assert.equal(nurture('expert', {}), false);
});

// ---- repositioning (8 Oct 2026): new offerings, retired values kept as aliases
const RETIRED = ['audience-journey-strategy', 'measurement-analytics', 'content-mlr-operations', 'field-virtual-engagement', 'platform-integration-automation'];
const OFFERINGS = ['campaign-operations', 'event-operations', 'omnichannel-strategy-orchestration', 'omnichannel-activation', 'media-planning-operations', 'marketing-operations', 'lifecycle-optimization', 'ai-search-optimization'];

test('form options are the eight offerings plus AI (and rfp and other for topics); no retired value is offered', () => {
  const topics = FORMS.expert.fields.topic.options.map((o) => o[0]);
  const scope = FORMS.rfp.fields.scope.options.map((o) => o[0]);
  assert.deepEqual(SOLUTION_OPTIONS.map((o) => o[0]), [...OFFERINGS, 'ai-cortex']);
  assert.deepEqual(topics, [...OFFERINGS, 'ai-cortex', 'rfp', 'other']);
  assert.deepEqual(scope, [...OFFERINGS, 'ai-cortex']);
  for (const r of RETIRED) { assert.ok(!topics.includes(r)); assert.ok(!scope.includes(r)); }
  for (const [, label] of [...FORMS.expert.fields.topic.options, ...SOLUTION_OPTIONS]) assert.ok(!/\b(OCO|OSO|OA|Tandem)\b|virtual|MLR/i.test(label), label);
});

test('retired topic values are accepted as aliases and mapped to the new offering', () => {
  const base = { fullName: 'Jo Buyer', email: 'jo@pharma.example', company: 'Pharma Co', role: 'director', privacy: 'on' };
  const expected = { 'audience-journey-strategy': 'omnichannel-strategy-orchestration', 'measurement-analytics': 'omnichannel-strategy-orchestration', 'content-mlr-operations': 'campaign-operations', 'field-virtual-engagement': 'omnichannel-activation', 'platform-integration-automation': 'marketing-operations' };
  assert.deepEqual(LEGACY_TOPIC_ALIASES, expected);
  for (const [old, now] of Object.entries(expected)) {
    const r = validateSubmission('expert', { ...base, topic: old });
    assert.equal(r.ok, true, old);
    assert.equal(r.data.topic, now);
    assert.deepEqual(r.data.legacy, { topic: old });
    assert.equal(route('expert', r.data), `practice:${now}`);
    assert.equal(route('expert', { topic: old }), `practice:${now}`, 'route() resolves an alias too');
    assert.ok(FORMS.expert.fields.topic.options.some((o) => o[0] === now), 'every alias target is a real option');
  }
  // A current value carries no legacy marker; unknown values are still rejected.
  assert.equal(validateSubmission('expert', { ...base, topic: 'media-planning-operations' }).data.legacy, undefined);
  assert.ok(validateSubmission('expert', { ...base, topic: 'virtual-reps' }).errors.topic);
  assert.equal(resolveTopic('other'), 'other');
  assert.equal(resolveTopic('constructor'), 'constructor');
});

test('case filter maps retired service values with the same alias table', () => {
  const js = readFileSync(join(ROOT, 'src/assets/js/filter.js'), 'utf8');
  const m = js.match(/SERVICE_ALIASES = ({[^}]*})/);
  assert.ok(m, 'filter.js has SERVICE_ALIASES');
  assert.deepEqual(JSON.parse(m[1].replace(/'/g, '"')), LEGACY_TOPIC_ALIASES);
});

test('RFP scope accepts retired values, maps and de-duplicates them', () => {
  const base = { fullName: 'Jo Buyer', email: 'jo@pharma.example', company: 'Pharma Co', role: 'procurement', rfpStage: 'rfi', timeline: '3-6', privacy: 'on' };
  const r = validateSubmission('rfp', { ...base, scope: ['audience-journey-strategy', 'measurement-analytics', 'omnichannel-strategy-orchestration', 'field-virtual-engagement', 'lifecycle-optimization'] });
  assert.equal(r.ok, true);
  assert.deepEqual(r.data.scope, ['omnichannel-strategy-orchestration', 'omnichannel-activation', 'lifecycle-optimization']);
  assert.equal(r.data.legacy.scope, 'audience-journey-strategy,measurement-analytics,field-virtual-engagement');
  assert.ok(validateSubmission('rfp', { ...base, scope: ['evil'] }).errors.scope);
});

test('practice routing table: every topic has a queue, old and new values share it', () => {
  for (const [v] of FORMS.expert.fields.topic.options) assert.ok(PRACTICE_GROUPS[v], v);
  assert.equal(practiceGroup('campaign-operations'), 'operations');
  assert.equal(practiceGroup('event-operations'), 'operations');
  assert.equal(practiceGroup('content-mlr-operations'), 'operations');
  assert.equal(practiceGroup('measurement-analytics'), 'strategy-activation');
  assert.equal(practiceGroup('field-virtual-engagement'), 'strategy-activation');
  assert.equal(practiceGroup('platform-integration-automation'), 'marketing-media');
  assert.equal(practiceGroup('ai-search-optimization'), 'growth');
  assert.equal(practiceGroup('nonsense'), 'general');
  // Queues match the offer groups in content/offer.json.
  const offer = JSON.parse(readFileSync(join(ROOT, 'content/offer.json'), 'utf8'));
  for (const g of offer.groups) for (const it of g.items.filter((x) => !x.kind)) assert.equal(PRACTICE_GROUPS[it.slug], g.id, it.slug);
});

test('redirects: the five retired service URLs go to their new homes, with fragments', () => {
  const { map } = JSON.parse(readFileSync(join(ROOT, 'content/redirects.json'), 'utf8'));
  assert.equal(map['/what-we-do/audience-journey-strategy/'], '/what-we-do/omnichannel-strategy-orchestration/');
  assert.equal(map['/what-we-do/measurement-analytics/'], '/what-we-do/omnichannel-strategy-orchestration/#measurement');
  assert.equal(map['/what-we-do/content-mlr-operations/'], '/what-we-do/campaign-operations/#content-review');
  assert.equal(map['/what-we-do/field-virtual-engagement/'], '/what-we-do/omnichannel-activation/#field');
  assert.equal(map['/what-we-do/platform-integration-automation/'], '/what-we-do/marketing-operations/');
  // Old source-site pages no longer point at a retired page; no chains.
  for (const [from, to] of Object.entries(map)) {
    assert.ok(!RETIRED.some((r) => to.includes(r)), `${from} -> ${to}`);
    assert.ok(!map[to.split('#')[0]], `no chains: ${from} -> ${to}`);
  }
  assert.equal(map['/measurement.html'], '/what-we-do/omnichannel-strategy-orchestration/#measurement');
  assert.equal(map['/execution.html'], '/what-we-do/omnichannel-activation/');
});

test('redirect helpers keep fragments, carry the query string and accept a missing slash', () => {
  const map = { '/a/': '/b/#frag', '/x.html': '/y/' };
  assert.equal(findRedirect(map, '/a/'), '/b/#frag');
  assert.equal(findRedirect(map, '/a'), '/b/#frag');
  assert.equal(findRedirect(map, '/nope/'), null);
  assert.equal(findRedirect(map, '/%E0%A4%A'), null);
  assert.equal(findRedirect(map, '/constructor'), null);
  assert.equal(redirectLocation('/b/#frag', ''), '/b/#frag');
  assert.equal(redirectLocation('/b/#frag', '?topic=x'), '/b/?topic=x#frag');
  assert.equal(redirectLocation('/y/', '?utm_source=e'), '/y/?utm_source=e');
  assert.equal(redirectLocation('/y/?a=1#f', '?b=2'), '/y/?a=1&b=2#f');
});

test('navigation: What we do lists the four offer groups and eight offerings; no retired links', () => {
  const c = loadContent(join(ROOT, 'content'));
  const groups = offerings(c);
  assert.equal(groups.length, 4);
  assert.deepEqual(groups.flatMap((g) => g.items.map((x) => x.slug)), OFFERINGS);
  for (const g of groups) for (const x of g.items) assert.ok(x.desc && x.desc.split(/\s+/).length <= 8, `${x.slug} menuDesc`);
  const m = String(menus(c).services.cols) + String(menus(c).services.foot);
  for (const r of RETIRED) assert.ok(!m.includes(r), r);
  assert.match(m, /Campaign &amp; Event Operations/);
  assert.match(m, /lifecycle-optimization/);
  assert.equal(menus(c).services.desc, 'Eight offerings in four groups');
});

test('download links are signed and expire', () => {
  const secret = 's3cret';
  const { exp, sig } = signDownload(secret, 'case-study-compendium');
  assert.equal(verifyDownload(secret, 'case-study-compendium', exp, sig), true);
  assert.equal(verifyDownload(secret, 'security-summary', exp, sig), false);
  assert.equal(verifyDownload('other', 'case-study-compendium', exp, sig), false);
  assert.equal(verifyDownload(secret, 'case-study-compendium', Date.now() - 1, sig), false);
});

test('content loads, validates, and totals count the duplicate saving once', () => {
  const c = loadContent(join(ROOT, 'content'));
  assert.equal(c.cases.length, 19);   // 17 + two parent cases added 12 Oct 2026 (docs/parent-audit/03-alignment-log.md)
  assert.equal(c.totals.savingsUsdM, 100);
  assert.equal(Math.round(c.totals.incrementalUsdM * 10) / 10, 176.2);
  assert.equal(c.totals.incrementalPrograms, 5);
  for (const k of c.cases) assert.ok(k.headline[0].value, `${k.slug} has a headline metric`);
});

// Case library build (8 Oct 2026, docs/case-library/CASE-LIBRARY-REVIEW.md §2–3).
const RETIRED_CASES = {
  'cardiovascular-loe-digital-rep-equivalence': '/case-studies/cardiovascular-digital-first-transition/',
  'ophthalmology-co-promotion': '/case-studies/npi-level-media-eye-care-launch/',
  'oncology-dormant-writer-reactivation': '/case-studies/metastatic-breast-cancer-reactivation/',
  'specialty-diagnostic-lead-generation': '/case-studies/hcp-consents-paid-social/',
};
const NEW_CASES = ['campaign-operations-hub-european-markets', 'mid-year-vendor-transition', 'launch-ready-marketing-operations', 'segment-led-hcp-journeys', 'npi-level-media-eye-care-launch', 'hcp-consents-paid-social'];

test('case library: retired cases are gone and 301 in one hop to a live page', () => {
  const c = loadContent(join(ROOT, 'content'));
  const map = c.redirects.map;
  for (const [slug, to] of Object.entries(RETIRED_CASES)) {
    assert.ok(!c.caseMap[slug], `${slug} retired`);
    assert.equal(map[`/case-studies/${slug}/`], to);
  }
  // No chains: no redirect target is itself a redirect source, and no target is a retired case.
  for (const [from, to] of Object.entries(map)) {
    const path = to.split('#')[0].split('?')[0];
    assert.ok(!map[path], `${from} -> ${to} chains`);
    assert.ok(!Object.keys(RETIRED_CASES).some((s) => path.includes(s)), `${from} points at a retired case`);
    const m = path.match(/^\/case-studies\/([^/]+)\/$/);
    if (m) assert.ok(c.caseMap[m[1]], `${from} -> unknown case ${m[1]}`);
  }
  // No content file still references a retired slug.
  for (const f of ['services', 'offer', 'site', 'lifecycle', 'ai', 'eventops', 'industries', 'company', 'resources', 'insights']) {
    const txt = readFileSync(join(ROOT, 'content', `${f}.json`), 'utf8');
    for (const slug of Object.keys(RETIRED_CASES)) assert.ok(!txt.includes(slug), `${f}.json references ${slug}`);
  }
});

test('case library: new cases follow the narrative schema and carry their flags', () => {
  const c = loadContent(join(ROOT, 'content'));
  for (const slug of NEW_CASES) {
    const k = c.caseMap[slug];
    assert.ok(k, slug);
    assert.ok(k.challenge.length && k.approach.length && k.delivered?.length && k.results.length, `${slug} has challenge, approach, delivered, impact`);
    // Owner decision 3 (13 Oct 2026): all cases stay, anonymised, with no publicity-approval flag.
    assert.ok(k.flags && typeof k.flags === 'object' && !k.flags.publicity, `${slug} has a flags object and no publicity flag`);
    assert.match(k.context, /^In an earlier engagement/, `${slug} earlier-engagement wording`);
    for (const key of Object.keys(k.flags)) {
      const [field, i] = key.split('.');
      if (i !== undefined) assert.ok(k[field]?.[Number(i)], `${slug} flag ${key} points at a real item`);
    }
  }
  // Conflicted figures stay out (review §4C, §4E, §4F; Risks §3, §4).
  const text = JSON.stringify(NEW_CASES.map((s) => { const { flags, sourceRef, ...rest } = c.caseMap[s]; return rest; }));
  for (const bad of ['4.2%', '70%', '60%', '6+', '3/5', '4.5/5', '$200', 'bought', 'expected', 'Eloqua']) assert.ok(!text.includes(bad), `new cases must not publish "${bad}"`);
});

test('case library: one featured case per offering, one case per offer cell', () => {
  const c = loadContent(join(ROOT, 'content'));
  const featured = [...c.services.map((s) => s.proof?.featured).filter(Boolean), c.eventops.featured.featured];
  for (const f of featured) assert.ok(c.caseMap[f], `featured ${f} exists`);
  assert.equal(new Set(featured).size, featured.length, 'no featured case repeats');
  const want = { 'campaign-operations': 'mid-year-vendor-transition', 'marketing-operations': 'campaign-operations-hub-european-markets', 'media-planning-operations': 'npi-level-media-eye-care-launch' };
  for (const [svc, slug] of Object.entries(want)) assert.equal(c.serviceMap[svc].proof.featured, slug);
  assert.ok(c.serviceMap['omnichannel-activation'].proof.also.some((a) => a.slug === 'segment-led-hcp-journeys'));
  assert.ok(c.serviceMap['ai-search-optimization'].proof.pending, 'AI Search keeps proof in preparation');
  const cells = c.offer.groups.flatMap((g) => g.items.filter((it) => it.kind === 'proof').map((it) => it.slug));
  assert.equal(cells.length, 4);
  assert.equal(new Set(cells).size, 4, 'no case in two offer cells');
  for (const s of cells) assert.ok(c.caseMap[s], `offer cell ${s} exists`);
  for (const s of [...c.site.featuredCases.home, ...c.site.featuredCases.menu]) assert.ok(!cells.includes(s), `${s} is both an offer cell and a homepage feature`);
});

// Parent alignment (12 Oct 2026, docs/parent-audit/03-alignment-log.md): every case adapted from
// indegene.com names its source; corrected figures match the parent.
test('parent alignment: adapted cases carry an indegene.com source and parent figures', () => {
  const c = loadContent(join(ROOT, 'content'));
  const adapted = c.cases.filter((k) => k.sourceFile || k.parentUrl);
  assert.ok(adapted.length >= 14, `${adapted.length} adapted cases`);
  for (const k of adapted) assert.match(k.parentUrl || '', /^https:\/\/www\.indegene\.com\/insights\/case-studies\/[a-z0-9-]+$/, `${k.slug} parentUrl`);
  assert.equal(c.caseMap['mid-year-vendor-transition'].parentUrl.endsWith('improve-intake-efficiency-by-65-percent'), true);
  const vals = (s) => c.caseMap[s].headline.map((h) => h.value);
  assert.deepEqual(vals('eu-channel-mix-optimization').slice(0, 2), ['~20%', '~10%']);
  assert.ok(vals('type-2-diabetes-nbrx-whitespace').includes('>101,160'));
  assert.ok(vals('urology-whitespace-primary-care').includes('1.9x') && vals('urology-whitespace-primary-care').includes('20.5x'));
  assert.deepEqual(vals('mid-year-vendor-transition'), ['65%', '40%', '25%']);
  assert.equal(c.eventops.featured.featured, 'integrated-hcp-event-framework');
  const txt = JSON.stringify(c.caseMap['mid-year-vendor-transition'].results) + JSON.stringify(c.caseMap['mid-year-vendor-transition'].headline);
  for (const bad of ['within 3 months', 'post-deployment', '100% post-go-live', 'Verso', 'SFMC']) assert.ok(!txt.includes(bad), `L02 must not publish "${bad}"`);
  assert.ok(!JSON.stringify(c.caseMap['metastatic-breast-cancer-reactivation'].approach).includes('medical information process'));
  const cr = c.credentials;
  assert.ok(!JSON.stringify(cr.ommoStats).match(/languages|countries|1\.8M/));
  assert.ok(cr.badges.some((b) => b.citation === "Leader in ISG's Provider Lens for Life Sciences Digital Services" && b.year === '2025'));
});

test('lead source keeps the path only (no query values)', () => {
  assert.equal(sourcePath('/contact/?topic=ai&email=jo%40pharma.example&utm_source=x'), '/contact/');
  assert.equal(sourcePath(''), '/');
});

test('validation strips control characters', () => {
  const r = validateSubmission('expert', { fullName: 'Jo\u0000 Buyer', email: 'jo@pharma.example', company: 'Pharma\u0007 Co', role: 'director', topic: 'campaign-operations', privacy: 'on' });
  assert.equal(r.ok, true);
  assert.equal(r.data.fullName, 'Jo Buyer');
  assert.equal(r.data.company, 'Pharma Co');
});

test('titles end " | OMMO · Indegene" once and stay within 60 characters', () => {
  assert.equal(pageTitle('Trust Center'), 'Trust Center | OMMO · Indegene');
  assert.equal(pageTitle('Omnichannel campaign and event operations | Indegene'), 'Omnichannel campaign and event operations | OMMO · Indegene');
  assert.equal(pageTitle('Contact | OMMO · Indegene'), 'Contact | OMMO · Indegene');
  assert.equal(pageTitle('About OMMO at Indegene'), 'About OMMO | OMMO · Indegene');
  assert.equal(pageTitle('Omnichannel Marketing & Media Operations'), 'Omnichannel Marketing & Media Operations | OMMO · Indegene');
  const long = pageTitle('$28.4M incremental sales from lapsed writers ($9.4M + $19M): Oncology case study');
  assert.ok(long.length <= 60, long);
  assert.ok(long.endsWith(' | OMMO · Indegene') && !long.slice(0, -18).includes('Indegene'));
});

test('descriptions keep whole sentences', () => {
  const short = 'One sentence that fits.';
  assert.equal(metaDescription(short), short);
  const d = metaDescription('First sentence is here. Second sentence is much longer and pushes the total well past the limit of one hundred and fifty-five characters for sure, yes it does.');
  assert.equal(d, 'First sentence is here.');
});

test('client IP: only trusted proxy hops are believed', () => {
  const h = { 'x-forwarded-for': '6.6.6.6, 203.0.113.9' };     // client-supplied entry, then the address our proxy saw
  assert.equal(clientIp(h, '10.0.0.1', 1), '203.0.113.9');
  assert.equal(clientIp(h, '10.0.0.1', 2), '6.6.6.6');
  assert.equal(clientIp(h, '10.0.0.1', 0), '10.0.0.1');        // no proxy configured: header ignored
  assert.equal(clientIp({}, '10.0.0.1', 1), '10.0.0.1');
});

test('cross-site POSTs are refused, same-origin ones pass', () => {
  const allowed = new Set(['https://site.example', 'http://127.0.0.1:4173']);
  assert.equal(crossSiteBlocked({ origin: 'https://site.example', 'sec-fetch-site': 'same-origin' }, allowed), false);
  assert.equal(crossSiteBlocked({ origin: 'https://evil.example' }, allowed), true);
  assert.equal(crossSiteBlocked({ 'sec-fetch-site': 'cross-site' }, allowed), true);
  assert.equal(crossSiteBlocked({}, allowed), false);            // non-browser clients: still rate limited and validated
});

test('events are allow-listed and stripped of query strings', () => {
  const out = sanitizeEvents({ events: [{ event: 'page_view', page: '/a/?email=x', referrer: 'https://x.example/p?q=1#h', evil: 'x', title: 'T' }, { event: 'not_allowed' }] });
  assert.deepEqual(out, [{ event: 'page_view', page: '/a/', referrer: 'https://x.example/p', title: 'T' }]);
});

test('body parsing ignores prototype keys', () => {
  const j = parseBody('{"__proto__":{"x":1},"a":"b"}', 'application/json');
  assert.equal(j.a, 'b'); assert.equal({}.x, undefined);
  const u = parseBody('a=1&a=2&constructor=x', 'application/x-www-form-urlencoded');
  assert.deepEqual(u.a, ['1', '2']); assert.equal(u.constructor, undefined);
});

// ---- server routing, on an ephemeral port against a throwaway site folder
const call = (port, path, { method = 'GET', headers = {}, body } = {}) => new Promise((resolve, reject) => {
  const req = request({ host: '127.0.0.1', port, path, method, headers, agent: false }, (res) => { let data = ''; res.on('data', (c) => { data += c; }); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data })); });
  req.on('error', reject);
  if (body) req.write(body);
  req.end();
});

test('server routing: health, redirects, traversal, methods, origin, inbox, rate limit', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ommo-site-'));
  const data = mkdtempSync(join(tmpdir(), 'ommo-data-'));
  writeFileSync(join(dir, 'index.html'), '<h1>home</h1>');
  writeFileSync(join(dir, '404.html'), '<h1>missing</h1>');
  writeFileSync(join(dir, '_redirects.json'), JSON.stringify({ '/old.html': '/new/', '/privacy/': 'https://www.indegene.com/policies/privacy-policy', '/what-we-do/measurement-analytics/': '/what-we-do/omnichannel-strategy-orchestration/#measurement', '/what-we-do/content-mlr-operations/': '/what-we-do/campaign-operations/#content-review' }));
  const leads = [];
  const handler = createHandler({
    dist: dir, privateDir: join(dir, 'private'), dataDir: data, leadsMax: 2, secret: 'x', verifier: mockVerifier,
    adapter: { name: 'test', async createLead(r) { leads.push(r); return { id: r.id }; }, async notify() {} },
    resources: { downloads: [] }, site: { baseUrl: 'https://site.example', consentText: { version: 'v1' } },
    allowedOrigins: [], log: { log() {}, error() {} },
  });
  const server = createServer(handler);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  try {
    let r = await call(port, '/healthz');
    assert.equal(r.status, 200); assert.equal(JSON.parse(r.body).ok, true);
    assert.ok(r.headers['content-security-policy'], 'security headers on every response');
    assert.ok(!/interest-cohort/.test(r.headers['permissions-policy']));
    r = await call(port, '/old.html'); assert.equal(r.status, 301); assert.equal(r.headers.location, '/new/');
    r = await call(port, '/what-we-do/measurement-analytics/?topic=x'); assert.equal(r.status, 301); assert.equal(r.headers.location, '/what-we-do/omnichannel-strategy-orchestration/?topic=x#measurement');
    r = await call(port, '/what-we-do/content-mlr-operations'); assert.equal(r.status, 301); assert.equal(r.headers.location, '/what-we-do/campaign-operations/#content-review');
    r = await call(port, '/privacy/'); assert.equal(r.status, 301); assert.match(r.headers.location, /^https:\/\/www\.indegene\.com\//);
    r = await call(port, '/index.html'); assert.equal(r.status, 301); assert.equal(r.headers.location, '/');
    r = await call(port, '/'); assert.equal(r.status, 200); assert.match(r.body, /home/);
    for (const p of ['/..%2f..%2fpackage.json', '/%2e%2e/package.json', '/_redirects.json', '/.env']) { r = await call(port, p); assert.equal(r.status, 404, p); }
    r = await call(port, '/api/leads'); assert.equal(r.status, 405);
    r = await call(port, '/', { method: 'POST' }); assert.equal(r.status, 405);
    r = await call(port, '/__local/leads'); assert.equal(r.status, 404, 'inbox is off unless enabled');
    const lead = JSON.stringify({ formType: 'expert', fullName: 'Jo Buyer', email: 'jo@pharma.example', company: 'Pharma Co', role: 'director', topic: 'campaign-operations', privacy: true, privacyVersion: 'v1', fillMs: 9000 });
    const jsonHeaders = { 'content-type': 'application/json', accept: 'application/json' };
    r = await call(port, '/api/leads', { method: 'POST', headers: { ...jsonHeaders, origin: 'https://evil.example' }, body: lead });
    assert.equal(r.status, 403); assert.equal(leads.length, 0);
    r = await call(port, '/api/leads', { method: 'POST', headers: { ...jsonHeaders, origin: 'https://site.example' }, body: lead });
    assert.equal(r.status, 200, r.body); assert.equal(leads.length, 1); assert.equal(leads[0].route, 'practice:campaign-operations'); assert.equal(leads[0].nurture, false);
    r = await call(port, '/api/leads', { method: 'POST', headers: jsonHeaders, body: '{"formType":"expert"}' });
    assert.equal(r.status, 422);
    r = await call(port, '/api/leads', { method: 'POST', headers: jsonHeaders, body: lead });
    assert.equal(r.status, 429, 'rate limited after leadsMax');
  } finally {
    await new Promise((r) => server.close(r));
    handler.close();
    rmSync(dir, { recursive: true, force: true }); rmSync(data, { recursive: true, force: true });
  }
});

// ---- final sign-off fixes (docs/repositioning/fix-platform-ui.md)
test('every form pattern compiles in browser (v flag) and server (u flag) modes (QA D2)', () => {
  for (const [type, f] of Object.entries(FORMS)) for (const [key, x] of Object.entries(f.fields)) {
    if (!x.pattern) continue;
    assert.doesNotThrow(() => new RegExp(x.pattern, 'v'), `${type}.${key}`);
    assert.doesNotThrow(() => new RegExp(x.pattern, 'u'), `${type}.${key}`);
  }
  const phone = new RegExp(FORMS.rfp.fields.phone.pattern, 'v');
  assert.ok(phone.test('+1 (555) 010-0000'));
  assert.ok(!phone.test('call me'));
});

test('redirects: /retired/index.html resolves in one hop and case is ignored (QA D9)', () => {
  const map = { '/a/': '/b/#frag', '/x.html': '/y/', '/index.html': '/' };
  assert.equal(findRedirect(map, '/a/index.html'), '/b/#frag');
  assert.equal(findRedirect(map, '/A/'), '/b/#frag');
  assert.equal(findRedirect(map, '/A'), '/b/#frag');
  assert.equal(findRedirect(map, '/X.HTML'), '/y/');
  assert.equal(findRedirect(map, '/Index.html'), '/');
  assert.equal(findRedirect(map, '/nope/index.html'), null);
  assert.equal(findRedirect(map, '/CONSTRUCTOR'), null);
});

test('sticky and drawer CTAs carry the page context (QA D3): topic in the URL, the rest in data attributes', () => {
  // Final round (re-audit 04 gap 4): the URL carries only the topic to preselect; src and case are data-contact-* attributes.
  assert.equal(contactHref({ path: '/what-we-do/lifecycle-optimization/' }), '/contact/?topic=lifecycle-optimization');
  assert.equal(contactHref({ path: '/eventops/' }), '/contact/?topic=event-operations');
  assert.equal(contactHref({ path: '/ai/' }), '/contact/?topic=ai-cortex');
  assert.equal(contactHref({ path: '/rfp/' }), '/contact/?topic=rfp');
  assert.equal(contactHref({ path: '/' }), '/contact/');
  assert.equal(contactHref({ path: '/what-we-do/' }), '/contact/');
  assert.equal(contactHref({ path: '/case-studies/x-y/' }), '/contact/');
  assert.equal(contactHref({ path: '/contact/' }), '/contact/');
  assert.deepEqual(contactContext({ path: '/case-studies/x-y/' }), { topic: '', case: 'x-y', src: 'case-studies-x-y' });
  const src = new RegExp(FORMS.expert.fields.src.pattern);
  for (const p of ['/', '/who-we-serve/animal-health/', '/what-we-do/campaign-operations/']) assert.ok(src.test(contactContext({ path: p }).src), p);
});

test('Who we serve menu: the two industry columns have different titles (UX P2-8)', () => {
  const c = loadContent(join(ROOT, 'content'));
  const titles = String(menus(c).industries.cols).match(/<p class="mega__col-title">[^<]*/g).map((t) => t.replace(/.*>/, ''));
  assert.equal(new Set(titles).size, titles.length, titles.join(' | '));
});

// ---------------------------------------------------------------- admin backend (wave 1)
const memRepo = (opts = {}) => openDb({ file: ':memory:', ...opts });

test('admin: scrypt password hashing and password rules', async () => {
  const h = await hashPassword('a long passphrase 123');
  assert.match(h, /^scrypt\$32768\$8\$1\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
  assert.notEqual(h, await hashPassword('a long passphrase 123'), 'salted');
  assert.equal(await verifyPassword('a long passphrase 123', h), true);
  assert.equal(await verifyPassword('a long passphrase 124', h), false);
  assert.equal(await verifyPassword('x', 'garbage'), false);
  assert.ok(passwordProblems('short', 'a@b.co').length);
  assert.ok(passwordProblems('admin@ommo.local', 'admin@ommo.local').length, 'not the email');
  assert.ok(passwordProblems('aaaaaaaaaaaaaaaa', 'a@b.co').length, 'not repetitive');
  assert.deepEqual(passwordProblems('correct horse battery', 'a@b.co'), []);
  const p = generatePassword();
  assert.equal(p.length, 20); assert.notEqual(p, generatePassword());
});

test('admin: sessions store only a hash, expire on idle and absolute timeouts, and can be destroyed', () => {
  let t = 1_000_000;
  const repo = memRepo({ now: () => t });
  const uid = repo.users.create({ email: 'a@b.co', name: 'A', passwordHash: 'x' });
  const s = createSessions({ repo, secret: 'k'.repeat(40), idleMs: 30 * 60e3, absoluteMs: 12 * 3600e3, now: () => t });
  const a = s.create(uid, { ip: '1.2.3.4' });
  const id = a.cookie.split('.')[0];
  const row = repo.db.prepare('SELECT * FROM sessions').get();
  assert.notEqual(row.id_hash, id, 'raw id is never stored');
  assert.equal(s.lookup(a.cookie).user.id, uid);
  assert.equal(s.lookup(`${id}.${'A'.repeat(43)}`), null, 'tampered signature rejected');
  assert.equal(s.lookup('nonsense'), null);
  t += 29 * 60e3; assert.ok(s.lookup(a.cookie), 'activity within the idle window keeps it alive');
  t += 31 * 60e3; assert.equal(s.lookup(a.cookie), null, 'idle timeout');
  const b = s.create(uid);
  for (let i = 0; i < 26; i++) { t += 28 * 60e3; s.lookup(b.cookie); }
  assert.equal(s.lookup(b.cookie), null, 'absolute timeout even with activity');
  const c = s.create(uid);
  s.destroy(c.cookie);
  assert.equal(s.lookup(c.cookie), null, 'logout invalidates');
  assert.ok(csrfValid({ csrf: c.csrf }, c.csrf));
  assert.ok(!csrfValid({ csrf: c.csrf }, ''));
  assert.ok(!csrfValid({ csrf: c.csrf }, c.csrf.slice(0, -1) + (c.csrf.endsWith('x') ? 'y' : 'x')));
  repo.close();
});

test('admin: lockout after repeated failures, generic errors, IP rate limit', async () => {
  let t = 5_000_000;
  const repo = memRepo({ now: () => t });
  repo.users.create({ email: 'a@b.co', name: 'A', passwordHash: await hashPassword('right password 1') });
  const login = (password, extra = {}) => attemptLogin({ repo, email: 'A@B.co', password, ip: '9.9.9.9', now: () => t, ...extra });
  const unknown = await attemptLogin({ repo, email: 'nobody@b.co', password: 'x', ip: '1.1.1.1' });
  const wrong = await login('nope');
  assert.equal(unknown.error, wrong.error, 'same message for unknown account and wrong password');
  for (let i = 1; i < LOCK_AFTER; i++) await login('nope');
  const locked = await login('right password 1');
  assert.equal(locked.ok, false, 'locked even with the right password');
  assert.equal(locked.error, wrong.error);
  t += LOCK_MS + 1;
  assert.equal((await login('right password 1')).ok, true, 'unlocks after the lock period');
  const limiter = createLimiter({ max: 2, windowMs: 60e3 });
  await login('nope', { ipLimiter: limiter }); await login('nope', { ipLimiter: limiter });
  const limited = await login('right password 1', { ipLimiter: limiter });
  assert.equal(limited.ok, false); assert.equal(limited.reason, 'rate_limited');
  repo.close();
});

test('admin: case validation mirrors the build rules', () => {
  const content = loadContent(join(ROOT, 'content'));
  const services = content.services;
  const good = content.cases[0];
  const v = (k, cases = content.cases.filter((x) => x.slug !== good.slug)) => validateCase(k, { cases, services, originalSlug: good.slug }).errors;
  assert.deepEqual(v(good), {}, 'the first case passes');
  for (const k of content.cases) assert.deepEqual(validateCase(k, { cases: content.cases.filter((x) => x !== k), services, originalSlug: k.slug }).errors, {}, k.slug);
  assert.ok(v({ ...good, cardTitle: 'x'.repeat(49) }).cardTitle, 'short title <= 48');
  assert.ok(v({ ...good, seoDescription: 'x'.repeat(156) }).seoDescription, 'description <= 155');
  assert.ok(v({ ...good, context: '' }).context, 'required');
  assert.ok(v({ ...good, challenge: [] }).challenge, 'required list');
  assert.ok(v({ ...good, headline: [{ value: '9%', label: '' }] }).headline, 'every figure has a label');
  assert.ok(v({ ...good, headline: [] }).headline, 'at least one figure');
  assert.ok(v({ ...good, slug: 'Bad Slug' }).slug, 'URL-safe slug');
  assert.ok(v({ ...good, slug: content.cases[1].slug }).slug, 'unique slug');
  assert.ok(v({ ...good, parentUrl: 'https://evil.example/insights/x' }).parentUrl);
  assert.ok(v({ ...good, parentUrl: 'http://www.indegene.com/x' }).parentUrl);
  assert.ok(v({ ...good, parentUrl: 'https://www.indegene.com.evil.example/x' }).parentUrl);
  assert.ok(!v({ ...good, parentUrl: 'https://www.indegene.com/insights/case-studies/x' }).parentUrl);
  assert.ok(v({ ...good, services: ['made-up'] }).services);
  assert.ok(v({ ...good, stage: 'Someday' }).stage);
  assert.ok(v({ ...good, usdIncremental: 'lots' }).usdIncremental);
  // Form parsing keeps fields the form does not edit and maps figures and flags.
  const parsed = parseCaseForm({ f_slug: 'new-case', f_challenge: 'one\n\n two ', fig_value_0: '9%', fig_label_0: 'growth', fig_index_0: '0', fig_value_1: '', fig_label_1: '', flag_key_0: 'results.0', flag_text_0: 'check it', f_services: ['campaign-operations', 'marketing-operations'] }, { headline: [{ value: '1%', label: 'x', verify: 'old note' }], custom: 1 });
  assert.deepEqual(parsed.challenge, ['one', 'two']);
  assert.deepEqual(parsed.headline, [{ value: '9%', label: 'growth' }], 'cleared verify note removed');
  assert.deepEqual(parsed.flags, { 'results.0': 'check it' });
  assert.deepEqual(parsed.services, ['campaign-operations', 'marketing-operations']);
  assert.equal(parsed.custom, 1);
});

test('admin: hidden cases are left out of the build and blocked while referenced', () => {
  const content = loadContent(join(ROOT, 'content'));
  const featured = content.services.find((s) => s.proof?.featured).proof.featured;
  const cases = content.cases.map((k) => (k.slug === featured ? { ...k, adminStatus: 'unpublished' } : k));
  assert.equal(publicCases(cases).length, cases.length - 1);
  assert.ok(publicCases(cases).every((k) => !('adminStatus' in k)));
  const docs = { 'case-studies': cases, services: content.services };
  assert.ok(findCaseRefs(docs, featured).length);
  const hidden = checkDocs(docs).find((i) => i.message.includes('hidden but still shown on'));
  assert.ok(hidden, 'hidden case still referenced is reported');
  assert.doesNotMatch(hidden.message, /\w\[\d+\]|\.proof|featuredCases/, 'no JSON paths in the message (Sprint 3)');
  const dir = mkdtempSync(join(tmpdir(), 'ommo-export-'));
  try { exportDocs(docs, dir); assert.ok(!readFileSync(join(dir, 'case-studies.json'), 'utf8').includes(`"slug": "${featured}"`)); } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('admin: a failed build keeps the live site; a good one goes live and can be rolled back', async () => {
  const root = mkdtempSync(join(tmpdir(), 'ommo-publish-'));
  const live = join(root, 'live'); mkdirSync(live);
  writeFileSync(join(live, 'index.html'), 'ORIGINAL');
  // Stand-in build scripts: one fails, one writes the site title from CONTENT_DIR into OMMO_OUT_DIR.
  const failing = join(root, 'fail.mjs'); writeFileSync(failing, "console.error('Content validation failed: boom'); process.exit(1);");
  const working = join(root, 'ok.mjs'); writeFileSync(working, "import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; const s = JSON.parse(readFileSync(join(process.env.CONTENT_DIR, 'site.json'), 'utf8')); mkdirSync(process.env.OMMO_OUT_DIR, { recursive: true }); writeFileSync(join(process.env.OMMO_OUT_DIR, 'index.html'), s.title);");
  const repo = memRepo();
  repo.content.insert('site', { title: 'v1' });
  const uid = repo.users.create({ email: 'a@b.co', name: 'A', passwordHash: 'x' });
  try {
    repo.content.saveDraft('site', { title: 'v2' }, uid);
    const bad = createPublisher({ repo, dataDir: join(root, 'data'), liveDir: live, buildScript: failing, log: { error() {} } });
    const r1 = await bad.publish({ userId: uid });
    assert.equal(r1.ok, false); assert.match(r1.output, /boom/);
    assert.equal(readFileSync(join(live, 'index.html'), 'utf8'), 'ORIGINAL', 'live site unchanged');
    assert.equal(repo.content.get('site').published.title, 'v1', 'drafts not marked published');
    assert.equal(repo.publishes.list().find((p) => p.kind === 'publish').status, 'failed');

    const good = createPublisher({ repo, dataDir: join(root, 'data'), liveDir: live, buildScript: working, log: { error() {} } });
    const r2 = await good.publish({ userId: uid, note: 'second' });
    assert.equal(r2.ok, true, r2.error);
    assert.equal(readFileSync(join(live, 'index.html'), 'utf8'), 'v2');
    assert.equal(repo.content.get('site').published.title, 'v2');
    assert.equal(repo.content.pending().length, 0);
    const baseline = repo.publishes.list().find((p) => p.kind === 'baseline');
    assert.ok(baseline && existsSync(join(root, 'data', 'releases', baseline.snapshot_dir, 'site', 'index.html')), 'previous site kept as a snapshot');
    const rb = await good.rollback({ userId: uid, id: baseline.id });
    assert.equal(rb.ok, true, rb.error);
    assert.equal(readFileSync(join(live, 'index.html'), 'utf8'), 'ORIGINAL');
    assert.equal(repo.content.get('site').published.title, 'v1', 'published docs follow the rollback');
    // Only the last five releases are kept.
    for (let i = 3; i <= 9; i++) { repo.content.saveDraft('site', { title: `v${i}` }, uid); assert.equal((await good.publish({ userId: uid })).ok, true); }
    assert.ok(readdirSync(join(root, 'data', 'releases')).length <= 5);
  } finally { repo.close(); rmSync(root, { recursive: true, force: true }); }
});

test('admin routes: sign-in rotates the session, CSRF required on POST, anonymous access refused', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ommo-site-'));
  const data = mkdtempSync(join(tmpdir(), 'ommo-admin-'));
  writeFileSync(join(dir, 'index.html'), '<h1>home</h1>'); writeFileSync(join(dir, '404.html'), 'missing');
  const handler = createHandler({ dist: dir, privateDir: join(dir, 'private'), dataDir: data, secret: 'x', resources: { downloads: [] }, site: { baseUrl: 'https://site.example', consentText: { version: 'v1' } }, log: { log() {}, error() {} } });
  const repo = handler.admin().repo;
  repo.users.create({ email: 'admin@ommo.local', name: 'Admin', passwordHash: await hashPassword('the right password'), mustChangePassword: false });
  const server = createServer(handler);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const form = (o) => new URLSearchParams(o).toString();
  const cookieOf = (r, name) => [].concat(r.headers['set-cookie'] || []).map((c) => c.split(';')[0]).find((c) => c.startsWith(`${name}=`));
  const urlenc = { 'content-type': 'application/x-www-form-urlencoded' };
  const signIn = async (extraCookie = '') => {
    const g = await call(port, '/admin/login');
    const token = /name="_login" value="([^"]+)"/.exec(g.body)[1];
    return call(port, '/admin/login', { method: 'POST', headers: { ...urlenc, cookie: [cookieOf(g, 'ommo_login'), extraCookie].filter(Boolean).join('; ') }, body: form({ _login: token, email: 'admin@ommo.local', password: 'the right password' }) });
  };
  try {
    let r = await call(port, '/admin/cases');
    assert.equal(r.status, 303); assert.equal(r.headers.location, '/admin/login');
    assert.equal(r.headers['cache-control'], 'no-store'); assert.match(r.headers['x-robots-tag'], /noindex/);
    assert.match(r.headers['content-security-policy'], /frame-ancestors 'none'/);
    r = await call(port, '/admin/publish', { method: 'POST', headers: urlenc, body: 'note=x' });
    // Sprint 3: refused with an HTML page that explains (never plain text); publish input is not kept.
    assert.equal(r.status, 401, 'anonymous POST refused'); assert.match(r.headers['content-type'], /text\/html/); assert.match(r.body, /session has ended/); assert.doesNotMatch(r.body, /changes are kept/);
    r = await call(port, '/admin/login', { method: 'POST', headers: urlenc, body: form({ email: 'admin@ommo.local', password: 'the right password' }) });
    assert.equal(r.status, 400, 'sign-in without the form token refused');
    const first = await signIn();
    assert.equal(first.status, 303); assert.equal(first.headers.location, '/admin');
    const c1 = cookieOf(first, 'ommo_admin');
    assert.match([].concat(first.headers['set-cookie']).join(), /HttpOnly; SameSite=Strict/);
    r = await call(port, '/admin', { headers: { cookie: c1 } });
    assert.equal(r.status, 200); assert.match(r.body, /Dashboard/);
    const csrf = /name="_csrf" value="([^"]+)"/.exec(r.body)[1];
    // CSRF: missing or wrong token refused; right token accepted.
    r = await call(port, '/admin/publish/discard', { method: 'POST', headers: { ...urlenc, cookie: c1 }, body: form({ key: 'site' }) });
    assert.equal(r.status, 403);
    r = await call(port, '/admin/publish/discard', { method: 'POST', headers: { ...urlenc, cookie: c1 }, body: form({ key: 'site', _csrf: `${csrf}x` }) });
    assert.equal(r.status, 403);
    r = await call(port, '/admin/publish/discard', { method: 'POST', headers: { ...urlenc, cookie: c1 }, body: form({ key: 'site', _csrf: csrf }) });
    assert.equal(r.status, 303);
    // Signing in again with the old cookie rotates it: the old session stops working.
    const second = await signIn(c1);
    const c2 = cookieOf(second, 'ommo_admin');
    assert.notEqual(c2, c1);
    assert.equal((await call(port, '/admin', { headers: { cookie: c1 } })).status, 303, 'old session gone');
    assert.equal((await call(port, '/admin', { headers: { cookie: c2 } })).status, 200);
    // Content was imported from content/*.json on first use.
    assert.ok(repo.content.get('case-studies').draft.length > 0);
    // Public routes unchanged.
    assert.equal((await call(port, '/')).status, 200);
    assert.equal((await call(port, '/healthz')).status, 200);
  } finally {
    await new Promise((r) => server.close(r));
    handler.close();
    rmSync(dir, { recursive: true, force: true }); rmSync(data, { recursive: true, force: true });
  }
});
