// Two-step verification for admin accounts: TOTP (RFC 6238 over RFC 4226 HOTP,
// HMAC-SHA1, 6 digits, 30 s step, +/-1 step tolerance), built on node:crypto only.
//
// Storage: one settings row per user, `mfa:user:<id>`, holding JSON with the TOTP
// secret encrypted (AES-256-GCM; key from MFA_ENCRYPTION_KEY, else a random key kept
// in the settings table), the last accepted time step (a code is accepted once), and
// the recovery codes as HMAC-SHA256 hashes (each works once). The secret and the
// otpauth:// URI are shown once, at enrolment; they are never shown again.
// Reset from the command line: node server/mfa-cli.mjs reset --email <email>.
import { createHmac, createCipheriv, createDecipheriv, randomBytes, hkdfSync, timingSafeEqual } from 'node:crypto';
import { LEGACY_NAME } from '../src/lib/db-file.mjs';

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32Encode(buf) {
  let bits = 0; let value = 0; let out = '';
  for (const byte of buf) {
    value = (value << 8) | byte; bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
export function base32Decode(str) {
  const s = String(str || '').toUpperCase().replace(/[\s=-]/g, '');
  let bits = 0; let value = 0; const out = [];
  for (const c of s) {
    const i = B32.indexOf(c);
    if (i === -1) throw new Error('invalid base32');
    value = (value << 5) | i; bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}

export function hotp(secret, counter, digits = 6) {
  const c = Buffer.alloc(8);
  c.writeBigUInt64BE(BigInt(counter));
  const h = createHmac('sha1', secret).update(c).digest();
  const o = h[h.length - 1] & 15;
  const bin = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(bin % 10 ** digits).padStart(digits, '0');
}
export const totpCounter = (t = Date.now(), step = 30) => Math.floor(t / 1000 / step);
export const totp = (secret, t = Date.now(), step = 30) => hotp(secret, totpCounter(t, step));

// Returns the matching time step, or -1. A step at or before lastCounter is refused (replay).
export function totpVerify(secret, code, { now = Date.now(), window = 1, lastCounter = -1, step = 30 } = {}) {
  const c = String(code || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(c)) return -1;
  const cur = totpCounter(now, step);
  for (let k = -window; k <= window; k++) {
    const ctr = cur + k;
    if (ctr <= lastCounter) continue;
    const a = Buffer.from(hotp(secret, ctr)); const b = Buffer.from(c);
    if (timingSafeEqual(a, b)) return ctr;
  }
  return -1;
}

export const otpauthUri = ({ secret, account, issuer = 'OMMO admin' }) =>
  `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;

// 10 codes like "k7m2-q9xd-4tpa" (60 bits each), lower-case base32 without look-alikes in groups.
export function generateRecoveryCodes(n = 10) {
  return Array.from({ length: n }, () => base32Encode(randomBytes(8)).slice(0, 12).toLowerCase().replace(/(.{4})(.{4})(.{4})/, '$1-$2-$3'));
}
const normalizeRecovery = (code) => String(code || '').toLowerCase().replace(/[^a-z2-7]/g, '');

// ---------------------------------------------------------------- store
export function createMfa({ repo, masterKey = process.env.MFA_ENCRYPTION_KEY, now = () => Date.now() }) {
  let master = masterKey;
  if (!master || String(master).length < 32) {
    master = repo.settings.get('mfa_key');
    if (!master) { master = randomBytes(32).toString('base64url'); repo.settings.set('mfa_key', master); }
  }
  // The HKDF labels keep the pre-rename code name (LEGACY_NAME): enrolled secrets and recovery-code
  // hashes were sealed with keys derived from them. Changing a label would lock out every MFA user.
  const encKey = Buffer.from(hkdfSync('sha256', Buffer.from(String(master)), Buffer.alloc(0), Buffer.from(`${LEGACY_NAME}-mfa-secret-v1`), 32));
  const macKey = Buffer.from(hkdfSync('sha256', Buffer.from(String(master)), Buffer.alloc(0), Buffer.from(`${LEGACY_NAME}-mfa-recovery-v1`), 32));
  const seal = (buf) => { const iv = randomBytes(12); const c = createCipheriv('aes-256-gcm', encKey, iv); const ct = Buffer.concat([c.update(buf), c.final()]); return `v1:${iv.toString('base64url')}:${c.getAuthTag().toString('base64url')}:${ct.toString('base64url')}`; };
  const open = (s) => {
    const [v, iv, tag, ct] = String(s || '').split(':');
    if (v !== 'v1') return null;
    try { const d = createDecipheriv('aes-256-gcm', encKey, Buffer.from(iv, 'base64url')); d.setAuthTag(Buffer.from(tag, 'base64url')); return Buffer.concat([d.update(Buffer.from(ct, 'base64url')), d.final()]); } catch { return null; }
  };
  const mac = (code) => createHmac('sha256', macKey).update(normalizeRecovery(code)).digest('base64url');
  const key = (userId) => `mfa:user:${Number(userId)}`;
  const read = (userId) => { try { return JSON.parse(repo.settings.get(key(userId)) || 'null'); } catch { return null; } };
  const write = (userId, rec) => repo.settings.set(key(userId), rec ? JSON.stringify(rec) : '');

  return {
    status(userId) {
      const r = read(userId);
      return { enabled: !!r?.enabled, pending: !!(r && !r.enabled && r.pending), recoveryLeft: r?.enabled ? (r.recovery || []).length : 0, enrolledAt: r?.enrolledAt || null };
    },
    enabled: (userId) => !!read(userId)?.enabled,
    // Start (or restart) enrolment: a new secret, kept pending until a code confirms it.
    begin(userId, account) {
      const r = read(userId);
      if (r?.enabled) return null;
      const secret = randomBytes(20);
      write(userId, { enabled: false, pending: seal(secret), startedAt: now() });
      const b32 = base32Encode(secret);
      return { secret: b32, uri: otpauthUri({ secret: b32, account }) };
    },
    // The pending secret again (only while not yet enabled, for a retry after a mistyped code).
    pendingSecret(userId, account) {
      const r = read(userId);
      if (!r || r.enabled || !r.pending) return null;
      const s = open(r.pending); if (!s) return null;
      const b32 = base32Encode(s);
      return { secret: b32, uri: otpauthUri({ secret: b32, account }) };
    },
    // Confirm with a code from the app. Returns the recovery codes (shown once) or null.
    confirm(userId, code) {
      const r = read(userId);
      if (!r || r.enabled || !r.pending) return null;
      const secret = open(r.pending); if (!secret) return null;
      const ctr = totpVerify(secret, code, { now: now() });
      if (ctr === -1) return null;
      const codes = generateRecoveryCodes();
      write(userId, { enabled: true, secret: r.pending, lastCounter: ctr, recovery: codes.map(mac), enrolledAt: now() });
      return codes;
    },
    // Second step at sign-in: a 6-digit code, or a recovery code (used up).
    verify(userId, code) {
      const r = read(userId);
      if (!r?.enabled) return { ok: false };
      const c = String(code || '').trim();
      if (/^\d{3}\s?\d{3}$/.test(c)) {
        const secret = open(r.secret); if (!secret) return { ok: false };
        const ctr = totpVerify(secret, c, { now: now(), lastCounter: r.lastCounter ?? -1 });
        if (ctr === -1) return { ok: false };
        write(userId, { ...r, lastCounter: ctr });
        return { ok: true, method: 'totp' };
      }
      if (normalizeRecovery(c).length === 12) {
        const h = mac(c);
        const i = (r.recovery || []).findIndex((x) => x.length === h.length && timingSafeEqual(Buffer.from(x), Buffer.from(h)));
        if (i === -1) return { ok: false };
        const recovery = r.recovery.slice(); recovery.splice(i, 1);
        write(userId, { ...r, recovery });
        return { ok: true, method: 'recovery', left: recovery.length };
      }
      return { ok: false };
    },
    disable(userId) { write(userId, null); },
  };
}
