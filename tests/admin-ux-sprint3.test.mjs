// Sprint 3 (admin UX + accessibility): figure removal, plain-language references, publish progress,
// session expiry with form recovery, table names, partner filter. Server-side, no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { request, createServer } from 'node:http';
import { mkdtempSync, rmSync, readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { parseCaseForm, validateCase, placeName, placeNames, figureUsage, findCaseRefs, figureRefProblems } from '../server/case-schema.mjs';
import { checkDocs, createPublisher } from '../server/publish.mjs';
import { openDb } from '../server/db.mjs';
import { hashPassword } from '../server/auth.mjs';
import { createHandler } from '../server/server.mjs';
import * as V from '../server/admin-views.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const docs = Object.fromEntries(readdirSync(join(ROOT, 'content')).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), JSON.parse(readFileSync(join(ROOT, 'content', f), 'utf8'))]));
const PATHY = /\w\[\d+\]|\.proof\b|featuredCases|services\.|site\./;

test('figures: clearing a stored figure keeps the row and is refused; only "Remove figure" removes it', () => {
  const existing = { headline: [{ value: '35%', label: 'more A' }, { value: '9%', label: 'more B' }, { value: '2x', label: 'more C' }] };
  const body = { fig_index_0: '0', fig_value_0: '35%', fig_label_0: 'more A', fig_index_1: '1', fig_value_1: '', fig_label_1: '', fig_verify_1: '', fig_index_2: '2', fig_value_2: '2x', fig_label_2: 'more C', fig_index_3: '', fig_value_3: '', fig_label_3: '' };
  const k = parseCaseForm(body, existing);
  assert.equal(k.headline.length, 3, 'no silent deletion, no renumbering');
  assert.equal(k.headline[2].value, '2x', 'figure 3 stays figure 3');
  const { errors } = validateCase({ ...k, slug: 'x' }, {});
  assert.match(errors.headline, /Figure 2 needs a value and a label.*Remove figure/);
  // Explicit removal (the confirmed button) drops exactly that row.
  const removed = parseCaseForm({ ...body, fig_value_1: '9%', fig_label_1: 'more B', fig_remove_confirmed: '1' }, existing);
  assert.deepEqual(removed.headline.map((m) => m.value), ['35%', '2x']);
  // An unused "new figure" row is ignored; a filled one is added.
  const added = parseCaseForm({ ...body, fig_value_1: '9%', fig_label_1: 'more B', fig_value_3: '4%', fig_label_3: 'new' }, existing);
  assert.deepEqual(added.headline.map((m) => m.value), ['35%', '9%', '2x', '4%']);
  // Hidden source index survives a re-render but is never serialised.
  assert.ok(!JSON.stringify(added).includes('figure source'));
});

test('references are described as pages and sections, never JSON paths', () => {
  assert.equal(placeName(docs, 'services[0].proof'), `${docs.services[0].name} page: featured proof`);
  assert.equal(placeName(docs, 'services[2].proof.also[0]'), `${docs.services[2].name} page: "Also see" tile 1`);
  assert.equal(placeName(docs, 'site.featuredCases.home[1]'), 'Home page: featured programs');
  assert.equal(placeName(docs, 'eventops.featured'), 'EventOps page: featured proof');
  for (const k of docs['case-studies']) for (const p of placeNames(docs, findCaseRefs(docs, k.slug))) assert.doesNotMatch(p, PATHY, p);
  const featured = docs.services.find((s) => s.proof?.featured && s.proof.figures?.length);
  const u = figureUsage(docs, featured.proof.featured);
  assert.ok(u.byValue[featured.proof.figures[0]].includes(`${featured.name} page: featured proof`));
  // A changed figure value: the Publish block and the case warnings use the same plain names.
  const cases = docs['case-studies'].map((k) => (k.slug === featured.proof.featured ? { ...k, headline: k.headline.map((m) => (m.value === featured.proof.figures[0] ? { ...m, value: 'CHANGED' } : m)) } : k));
  const issues = checkDocs({ ...docs, 'case-studies': cases });
  const fig = issues.find((i) => i.message.includes(`"${featured.proof.figures[0]}"`));
  assert.ok(fig, 'publish is blocked');
  assert.match(fig.message, new RegExp(`${featured.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} page: featured proof`));
  assert.doesNotMatch(fig.message, PATHY);
  assert.ok(figureRefProblems({ ...docs, 'case-studies': cases }).every((p) => p.place && !PATHY.test(p.place)));
});

test('publish progress: steps check -> export -> build -> swap with timings', async () => {
  const root = mkdtempSync(join(tmpdir(), 'ommo-progress-'));
  const live = join(root, 'live'); mkdirSync(live); mkdirSync(join(root, 'none'));
  const script = join(root, 'ok.mjs'); writeFileSync(script, "import { mkdirSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; await new Promise((r) => setTimeout(r, 300)); mkdirSync(process.env.OMMO_OUT_DIR, { recursive: true }); writeFileSync(join(process.env.OMMO_OUT_DIR, 'index.html'), 'x');");
  const repo = openDb({ dataDir: join(root, 'data'), contentDir: join(root, 'none') });
  try {
    repo.content.insert('site', { title: 'v1' });
    const uid = repo.users.create({ email: 'a@b.co', name: 'A', passwordHash: 'x' });
    repo.content.saveDraft('site', { title: 'v2' }, uid);
    const pub = createPublisher({ repo, dataDir: join(root, 'data'), liveDir: live, buildScript: script, log: { error() {} } });
    assert.equal(pub.progress(), null);
    const run = pub.publish({ userId: uid });
    await new Promise((r) => setTimeout(r, 150));
    const mid = pub.progress();
    assert.equal(mid.running, true);
    assert.deepEqual(mid.steps.map((s) => s.label), ['Check the drafts', 'Export the drafts', 'Build the site', 'Put the new build live']);
    assert.equal(mid.steps.find((s) => s.state === 'active')?.id, 'build');
    const r = await run;
    assert.equal(r.ok, true);
    const end = pub.progress();
    assert.equal(end.running, false); assert.equal(end.ok, true);
    assert.ok(end.steps.every((s) => s.state === 'done' && s.ms >= 0));
    assert.ok(end.elapsedMs >= 300);
  } finally { repo.close(); rmSync(root, { recursive: true, force: true }); }
});

test('views: every table is named, empty tables get a row, counters are not live regions', () => {
  const user = { name: 'A', role: 'admin' };
  const out = V.publishPage({ user, csrf: 't', summary: [], issues: [], history: [], preview: null });
  assert.match(out, /<table class="table"><caption class="visually-hidden">Publish history<\/caption>/);
  assert.match(out, /Nothing to show yet/);
  assert.match(out, /usually takes under a minute/i);   // honest: publishing measured 31 to 57 s (final round)
  assert.doesNotMatch(out, /10 seconds/);
  assert.match(out, /id="build-progress"/);
  assert.doesNotMatch(out, /about 10 seconds/);
  assert.match(out, /role="dialog"|<dialog class="idle"/);
  const k = { ...docs['case-studies'][0] };
  const edit = V.caseEditPage({ user, csrf: 't', k, ctx: { services: docs.services, originalSlug: k.slug }, usage: { ...figureUsage(docs, k.slug), original: k.headline } });
  assert.doesNotMatch(edit, /class="counter"[^>]*aria-live/);
  assert.match(edit, /aria-describedby="[^"]*f_cardTitle-count/);
  const ids = [...edit.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i && x !== 'g-status');   // g-status: new-case only
  assert.deepEqual(dup, [], 'unique ids');
  for (const s of ['Identity', 'Classification', 'Story', 'Figures', 'Sources and verification', 'Visual brief', 'Image', 'Status']) assert.ok(edit.includes(`>${s}</a>`), `index links ${s}`);
  assert.match(edit, /Remove figure 1/);
  assert.doesNotMatch(edit.replace(/<[^>]+>/g, ''), /Referenced in:|services\[\d/);
});

// ---------------------------------------------------------------- HTTP: expired session keeps the form
const call = (port, path, { method = 'GET', headers = {}, body } = {}) => new Promise((resolve, reject) => {
  const req = request({ host: '127.0.0.1', port, path, method, headers, agent: false }, (res) => { let b = ''; res.on('data', (d) => { b += d; }); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: b })); });
  req.on('error', reject); if (body) req.write(body); req.end();
});
const cookieOf = (r, name) => [].concat(r.headers['set-cookie'] || []).map((c) => c.split(';')[0]).find((c) => c.startsWith(`${name}=`));
const urlenc = { 'content-type': 'application/x-www-form-urlencoded' };

test('session: status, keep-alive, expired POST -> HTML page, input restored once after sign-in', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ommo-s3-site-'));
  const dataDir = mkdtempSync(join(tmpdir(), 'ommo-s3-'));
  writeFileSync(join(dir, 'index.html'), '<h1>home</h1>'); writeFileSync(join(dir, '404.html'), 'missing');
  const handler = createHandler({ dist: dir, privateDir: join(dir, 'private'), dataDir, secret: 'x', resources: { downloads: [] }, site: { baseUrl: 'https://site.example', consentText: { version: 'v1' } }, log: { log() {}, error() {} } });
  handler.admin().repo.users.create({ email: 'ed@ommo.local', name: 'Ed', role: 'editor', passwordHash: await hashPassword('a long enough password 1'), mustChangePassword: false });
  const srv = createServer(handler);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const signIn = async (jar = '') => {
    const g = await call(port, '/admin/login', { headers: jar ? { cookie: jar } : {} });
    const login = cookieOf(g, 'ommo_login'); const token = /name="_login" value="([^"]+)"/.exec(g.body)[1];
    return call(port, '/admin/login', { method: 'POST', headers: { ...urlenc, cookie: [login, jar].filter(Boolean).join('; ') }, body: new URLSearchParams({ _login: token, email: 'ed@ommo.local', password: 'a long enough password 1' }).toString() });
  };
  try {
    let r = await call(port, '/admin/session/status');
    assert.deepEqual(JSON.parse(r.body).signedIn, false);
    const first = await signIn();
    const sess = cookieOf(first, 'ommo_admin');
    r = await call(port, '/admin/session/status', { headers: { cookie: sess } });
    const st = JSON.parse(r.body);
    assert.equal(st.signedIn, true); assert.ok(st.remainingMs > 0 && st.warnMs === 5 * 60 * 1000);
    r = await call(port, '/admin/cases/mid-year-vendor-transition', { headers: { cookie: sess } });
    assert.match(r.body, /Shown on:<\/strong> Campaign Operations page: featured proof/);
    const csrf = /name="_csrf" value="([^"]+)"/.exec(r.body)[1];
    r = await call(port, '/admin/session/keepalive', { method: 'POST', headers: { ...urlenc, cookie: sess, accept: 'application/json' }, body: `_csrf=${csrf}` });
    assert.equal(JSON.parse(r.body).signedIn, true);
    // The session ends (signed out elsewhere); the next save keeps its fields, never the token.
    await call(port, '/admin/logout', { method: 'POST', headers: { ...urlenc, cookie: sess }, body: `_csrf=${csrf}` });
    r = await call(port, '/admin/cases/mid-year-vendor-transition', { method: 'POST', headers: { ...urlenc, cookie: sess }, body: new URLSearchParams({ _csrf: csrf, f_cardTitle: 'Kept after expiry', fig_value_0: '65%' }).toString() });
    assert.equal(r.status, 401); assert.match(r.headers['content-type'], /text\/html/);
    assert.match(r.body, /Your changes are kept/);
    const resume = cookieOf(r, 'ommo_resume');
    assert.ok(resume);
    r = await call(port, '/admin/login', { headers: { cookie: resume } });
    assert.match(r.body, /get back the changes/);
    const again = await signIn(resume);
    assert.equal(again.headers.location, '/admin/cases/mid-year-vendor-transition?restore=1');
    const s2 = cookieOf(again, 'ommo_admin');
    r = await call(port, `/admin/restore?p=${encodeURIComponent('/admin/cases/mid-year-vendor-transition')}`, { headers: { cookie: `${s2}; ${resume}` } });
    const kept = JSON.parse(r.body);
    assert.deepEqual(kept.fields.find((f) => f[0] === 'f_cardTitle'), ['f_cardTitle', 'Kept after expiry']);
    assert.ok(!kept.fields.some((f) => f[0] === '_csrf'), 'the form token is never kept');
    r = await call(port, `/admin/restore?p=${encodeURIComponent('/admin/cases/mid-year-vendor-transition')}`, { headers: { cookie: `${s2}; ${resume}` } });
    assert.deepEqual(JSON.parse(r.body).fields, [], 'restored once only');
    // Script calls after expiry get JSON, not a page.
    r = await call(port, '/admin/session/keepalive', { method: 'POST', headers: { ...urlenc, cookie: sess, accept: 'application/json' }, body: `_csrf=${csrf}` });
    assert.equal(r.status, 401); assert.equal(JSON.parse(r.body).signedIn, false);
  } finally {
    srv.closeAllConnections?.(); await new Promise((r) => srv.close(r));
    handler.close?.();
    rmSync(dataDir, { recursive: true, force: true }); rmSync(dir, { recursive: true, force: true });
  }
});
