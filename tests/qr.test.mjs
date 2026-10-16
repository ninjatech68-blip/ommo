// QR encoder (server/qr.mjs) and the MFA set-up page that uses it (final round, Squad B2).
// The encoder was checked once against an independent decoder (jsQR 1.4.0, not a dependency): 80 of 80
// samples decoded, versions 1-27, ECC L/M/Q/H. The snapshots below pin that verified output.
//   node --test tests/qr.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { qrMatrix, qrSvg } from '../server/qr.mjs';
import { mfaPage } from '../server/admin-mfa.mjs';

const hash = (m) => createHash('sha256').update(m.modules.map((r) => r.map((x) => (x ? 1 : 0)).join('')).join('\n')).digest('hex');
const URI = 'otpauth://totp/OMMO%20admin:a%40b.example?secret=JBSWY3DPEHPK3PXP&issuer=OMMO%20admin&algorithm=SHA1&digits=6&period=30';

test('qr: version choice, finder patterns, timing and snapshots of decoder-verified output', () => {
  const a = qrMatrix('HELLO WORLD');
  assert.equal(a.size, 21); assert.equal(a.version, 1);
  const b = qrMatrix(URI);
  assert.equal(b.version, 7); assert.equal(b.size, 45);
  for (const m of [a, b]) {
    const s = m.size; const at = (x, y) => m.modules[y][x];
    for (const [ox, oy] of [[0, 0], [s - 7, 0], [0, s - 7]]) {
      for (let i = 0; i < 7; i++) { assert.ok(at(ox + i, oy) && at(ox + i, oy + 6) && at(ox, oy + i) && at(ox + 6, oy + i), 'finder ring'); }
      assert.ok(at(ox + 3, oy + 3) && !at(ox + 1, oy + 1), 'finder centre and gap');
    }
    for (let i = 8; i < s - 8; i++) { assert.equal(at(i, 6), i % 2 === 0); assert.equal(at(6, i), i % 2 === 0); }
    assert.ok(at(8, s - 8), 'dark module');
  }
  assert.equal(hash(a), '2d21897bf5a7ac606d02da07bdd5e7f02a8b90097f12404b1f7d764f18ef618c');
  assert.equal(hash(b), '0fab5c24dc7d88b44fac80ddba8be63be1bf6de8c5f1121b531d624af0c22525');
  assert.throws(() => qrMatrix('x'.repeat(3000), { ecl: 'H' }), /too long/);
});

test('qr: SVG is CSP-safe (no script, no style), named, with a quiet zone', () => {
  const svg = qrSvg(URI, { id: 'mfa-qr', title: 'QR <code> & key' });
  assert.match(svg, /^<svg [^>]*role="img" aria-labelledby="mfa-qr-title"/);
  assert.match(svg, /<title id="mfa-qr-title">QR &lt;code&gt; &amp; key<\/title>/);
  assert.match(svg, /viewBox="0 0 53 53"/, '45 modules + 2 x 4 quiet zone');
  assert.doesNotMatch(svg, /<script|style=|<style|on\w+=/i);
});

test('MFA set-up page shows the QR code and keeps the manual key and link', () => {
  const out = mfaPage({ user: { id: 1, name: 'A', role: 'admin' }, csrf: 't', status: { enabled: false }, setup: { secret: 'JBSWY3DPEHPK3PXP', uri: URI } });
  assert.match(out, /<svg [^>]*id="mfa-qr"/);
  assert.match(out, /Scan this QR code/);
  assert.match(out, /JBSW Y3DP EHPK 3PXP/, 'manual key, grouped');
  assert.ok(out.includes(URI.replace(/&/g, '&amp;')), 'otpauth link still shown');
});
