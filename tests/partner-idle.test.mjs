// Partner portal session timeout warning (WCAG 2.2.1, final round, Squad B2): the dialog on signed-in
// pages, the read-only status endpoint and "Stay signed in" (keepalive). Browser behaviour (focus, live
// announcements, axe) is covered in tests/admin-a11y.mjs.
//   node --test tests/partner-idle.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb } from '../server/db.mjs';
import { hashPassword } from '../server/auth.mjs';
import { createPartnerPortal, listView, loginView, PARTNER_IDLE_MS } from '../server/partner.mjs';

const call = (port, path, { method = 'GET', headers = {}, body } = {}) => new Promise((resolve, reject) => {
  const req = request({ host: '127.0.0.1', port, path, method, headers, agent: false }, (res) => { let d = ''; res.on('data', (c) => { d += c; }); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: d })); });
  req.on('error', reject); if (body) req.write(body); req.end();
});

test('partner views: the timeout dialog and script only on signed-in pages', () => {
  const out = listView({ partner: { name: 'A' }, csrf: 'tok', resources: [] });
  assert.match(out, /<dialog class="idle" id="idle-dialog" aria-labelledby="idle-title" aria-describedby="idle-desc">/);
  assert.match(out, /<script src="\/partner\/assets\/partner\.js" defer><\/script>/);
  assert.match(out, /action="\/partner\/session\/keepalive"[^>]*><input type="hidden" name="_csrf" value="tok"><button class="btn" type="submit" autofocus>Stay signed in<\/button>/);
  assert.match(out, /role="status" aria-live="polite" data-idle-live/);
  assert.match(out, /<body data-session="1">/);
  assert.doesNotMatch(out, /<script>|style="/, 'CSP-safe: no inline script or style');
  const login = loginView({ token: 't' });
  assert.doesNotMatch(login, /idle-dialog|partner\.js/);
});

test('partner session: status is read-only, keepalive needs the CSRF token and extends the session', async () => {
  let t = Date.UTC(2026, 9, 15, 12);
  const now = () => t;
  const repo = openDb({ file: ':memory:', now });
  repo.partners.create({ name: 'A', username: 'alpha', passwordHash: await hashPassword('partner password 1') });
  const up = mkdtempSync(join(tmpdir(), 'ommo-pidle-'));
  const portal = createPartnerPortal({ repo, uploadsDir: up, sessionSecret: 's'.repeat(40), now, log: { error() {} } });
  const server = createServer((req, res) => portal(req, res, new URL(req.url, 'http://x'), '127.0.0.1'));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  try {
    assert.deepEqual(JSON.parse((await call(port, '/partner/session/status')).body).signedIn, false, 'no cookie: signed out');
    const r = await call(port, '/partner/login', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'sec-fetch-site': 'same-origin' }, body: 'username=alpha&password=partner%20password%201' });
    assert.equal(r.status, 303);
    const cookie = [].concat(r.headers['set-cookie']).map((c) => c.split(';')[0]).find((c) => c.startsWith('ommo_partner='));
    const list = await call(port, '/partner/', { headers: { cookie } });
    const csrf = /name="_csrf" value="([^"]+)"/.exec(list.body)[1];
    t += 20 * 60 * 1000;
    let st = JSON.parse((await call(port, '/partner/session/status', { headers: { cookie } })).body);
    assert.equal(st.signedIn, true); assert.equal(st.idleMs, PARTNER_IDLE_MS); assert.equal(st.warnMs, 5 * 60 * 1000);
    assert.equal(st.remainingMs, 10 * 60 * 1000);
    t += 1000;
    st = JSON.parse((await call(port, '/partner/session/status', { headers: { cookie } })).body);
    assert.equal(st.remainingMs, 10 * 60 * 1000 - 1000, 'status does not extend the session');
    const post = (body) => call(port, '/partner/session/keepalive', { method: 'POST', headers: { cookie, 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json', 'sec-fetch-site': 'same-origin' }, body });
    assert.equal((await post('_csrf=wrong')).status, 403);
    const k = await post(`_csrf=${encodeURIComponent(csrf)}`);
    assert.equal(k.status, 200);
    assert.equal(JSON.parse(k.body).remainingMs, PARTNER_IDLE_MS, '"Stay signed in" restarts the 30 minutes');
    t += PARTNER_IDLE_MS + 1;
    const late = await post(`_csrf=${encodeURIComponent(csrf)}`);
    assert.equal(late.status, 401); assert.equal(JSON.parse(late.body).signedIn, false, 'expired: keepalive cannot revive it');
  } finally { await new Promise((r) => server.close(r)); repo.close(); rmSync(up, { recursive: true, force: true }); }
});
