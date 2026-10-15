// Admin authentication: scrypt password hashes, server-side sessions (only a
// hash of the session id is stored; the cookie carries id + HMAC), CSRF tokens,
// rate limiting and account lockout. No third-party code.
import { scrypt, randomBytes, timingSafeEqual, createHmac, createHash } from 'node:crypto';
import { commonPasswordReason } from './password-policy.mjs';

// ---------------------------------------------------------------- passwords
const SCRYPT = { N: 1 << 15, r: 8, p: 1, keylen: 64 };
const scryptAsync = (pw, salt, { N, r, p, keylen }) => new Promise((resolve, reject) => {
  scrypt(pw, salt, keylen, { N, r, p, maxmem: 128 * N * r * 2 }, (err, key) => (err ? reject(err) : resolve(key)));
});

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(String(password).normalize('NFKC'), salt, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, N, r, p, saltB64, keyB64] = parts;
  const expected = Buffer.from(keyB64, 'base64');
  const params = { N: Number(N), r: Number(r), p: Number(p), keylen: expected.length };
  if (!(params.N > 1 && params.N <= 1 << 20) || !(params.r >= 1 && params.r <= 32) || !(params.p >= 1 && params.p <= 16) || expected.length < 32) return false;
  const key = await scryptAsync(String(password).normalize('NFKC'), Buffer.from(saltB64, 'base64'), params);
  return timingSafeEqual(key, expected);
}

// A hash to verify against when the account does not exist, so response time does not reveal it.
let dummyHash = null;
export const dummyVerify = async (password) => { dummyHash ||= await hashPassword(randomBytes(12).toString('hex')); await verifyPassword(password, dummyHash); return false; };

export const PASSWORD_MIN = 12;
export function passwordProblems(password, email, extraWords = []) {
  const pw = String(password || '');
  const out = [];
  if (pw.length < PASSWORD_MIN) out.push(`Use at least ${PASSWORD_MIN} characters.`);
  if (pw.length > 200) out.push('Use 200 characters or fewer.');
  const e = String(email || '').trim().toLowerCase();
  if (e && (pw.toLowerCase() === e || pw.toLowerCase() === e.split('@')[0])) out.push('The password must not be your email address.');
  if (pw && new Set(pw).size < 4) out.push('Use a less repetitive password.');
  if (!out.length) { const common = commonPasswordReason(pw, [e.split('@')[0], ...extraWords]); if (common) out.push(common); }
  return out;
}

// Random one-time password: 20 characters from an unambiguous alphabet.
export function generatePassword(length = 20) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = randomBytes(length * 2);
  let out = '';
  for (const b of bytes) { if (b < 256 - (256 % alphabet.length)) out += alphabet[b % alphabet.length]; if (out.length === length) break; }
  return out.length === length ? out : generatePassword(length);
}

export const safeEqual = (a, b) => {
  const x = Buffer.from(String(a ?? ''));
  const y = Buffer.from(String(b ?? ''));
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
};
export const sha256 = (s) => createHash('sha256').update(String(s)).digest('hex');

// ---------------------------------------------------------------- sessions
export const SESSION_COOKIE = 'ommo_admin';
export const IDLE_MS = 30 * 60 * 1000;
export const ABSOLUTE_MS = 12 * 60 * 60 * 1000;

// store/users default to the admin tables; the partner portal passes repo.partnerSessions / repo.partners.
export function createSessions({ repo, secret, idleMs = IDLE_MS, absoluteMs = ABSOLUTE_MS, now = () => Date.now(), store = repo.sessions, users = repo.users }) {
  if (!secret || String(secret).length < 32) throw new Error('session secret must be at least 32 characters');
  const sign = (id) => createHmac('sha256', secret).update(id).digest('base64url');
  return {
    idleMs, absoluteMs,
    create(userId, { ip, ua } = {}) {
      const id = randomBytes(32).toString('base64url');
      const csrf = randomBytes(32).toString('base64url');
      store.create({ idHash: sha256(id), userId, csrf, expiresAt: now() + absoluteMs, ip, ua });
      return { cookie: `${id}.${sign(id)}`, csrf };
    },
    // Returns { session, user } for a valid cookie, else null (expired sessions are deleted).
    lookup(cookieValue) {
      const m = /^([A-Za-z0-9_-]{43})\.([A-Za-z0-9_-]{43})$/.exec(String(cookieValue || ''));
      if (!m || !safeEqual(sign(m[1]), m[2])) return null;
      const idHash = sha256(m[1]);
      const session = store.get(idHash);
      if (!session) return null;
      const t = now();
      if (session.expires_at <= t || session.last_seen_at + idleMs <= t) { store.delete(idHash); return null; }
      const user = users.byId(session.user_id);
      if (!user) { store.delete(idHash); return null; }
      if (t - session.last_seen_at > 15 * 1000) store.touch(idHash, t);
      return { session, user };
    },
    destroy(cookieValue) {
      const id = String(cookieValue || '').split('.')[0];
      if (id) store.delete(sha256(id));
    },
    purge() { store.purge(now(), idleMs); },
  };
}

export const csrfValid = (session, token) => !!session && safeEqual(session.csrf, token);

// ---------------------------------------------------------------- sign-in
export const LOCK_AFTER = 5;
export const LOCK_MS = 15 * 60 * 1000;
export const GENERIC_LOGIN_ERROR = 'Sign-in failed. Check your email address and password. After repeated failures, sign-in is paused for 15 minutes.';

// Rate-limit key for a client address (security review SR-05). An IPv6 client usually
// controls a whole /64, so IPv6 addresses are keyed by their /64 prefix; IPv4 and
// IPv4-mapped addresses are keyed by the address itself.
export function rateKey(ip) {
  let s = String(ip || 'unknown').trim().toLowerCase().replace(/%.*$/, '');
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(s);
  if (mapped) return mapped[1];
  if (!s.includes(':')) return s;
  if (s.includes('.')) s = s.replace(/:[\d.]+$/, ':0:0');   // embedded IPv4 tail: not part of the /64
  const [head, tail = null] = s.split('::');
  const h = head ? head.split(':') : [];
  const t = tail === null ? [] : tail ? tail.split(':') : [];
  const groups = tail === null ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t];
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return s;
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

// Sliding-window limiter (in memory, per process).
export function createLimiter({ max, windowMs, now = () => Date.now() }) {
  const hits = new Map();
  return {
    hit(key) {
      const t = now();
      const list = (hits.get(key) || []).filter((x) => t - x < windowMs);
      if (list.length >= max) { hits.set(key, list); return false; }
      list.push(t); hits.set(key, list);
      return true;
    },
    prune() { const t = now(); for (const [k, l] of hits) { const keep = l.filter((x) => t - x < windowMs); keep.length ? hits.set(k, keep) : hits.delete(k); } },
  };
}

// Verify credentials with per-IP rate limiting and per-account lockout.
// Every failure returns the same generic result.
// secondFactor(user) -> true when the account has two-step verification: a correct password
// then returns { ok, user, secondFactor: true } and the sign-in is recorded only after the code.
export async function attemptLogin({ repo, email, password, ip, ipLimiter, accountLimiter, secondFactor, now = () => Date.now() }) {
  const fail = { ok: false, error: GENERIC_LOGIN_ERROR };
  const addr = String(email || '').trim().toLowerCase().slice(0, 254);
  if (ipLimiter && !ipLimiter.hit(rateKey(ip))) { repo.audit.add({ action: 'login.rate_limited', entityType: 'ip', entityId: ip }); return { ...fail, reason: 'rate_limited' }; }
  if (accountLimiter && addr && !accountLimiter.hit(addr)) { await dummyVerify(password); return { ...fail, reason: 'rate_limited' }; }
  const user = addr ? repo.users.byEmail(addr) : null;
  if (!user) { await dummyVerify(password); repo.audit.add({ action: 'login.failed', entityType: 'ip', entityId: ip }); return { ...fail, reason: 'unknown' }; }
  if (user.locked_until && user.locked_until > now()) { await dummyVerify(password); repo.audit.add({ userId: user.id, action: 'login.locked', entityType: 'user', entityId: user.id }); return { ...fail, reason: 'locked' }; }
  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) {
    const lock = user.failed_attempts + 1 >= LOCK_AFTER ? now() + LOCK_MS : null;
    repo.users.recordFailure(user.id, lock);
    repo.audit.add({ userId: user.id, action: lock ? 'account.locked' : 'login.failed', entityType: 'user', entityId: user.id, diff: { ip } });
    return { ...fail, reason: lock ? 'locked_now' : 'bad_password' };
  }
  if (secondFactor?.(user)) {
    repo.audit.add({ userId: user.id, action: 'login.password_ok', entityType: 'user', entityId: user.id, diff: { ip } });
    return { ok: true, user, secondFactor: true };
  }
  repo.users.recordLogin(user.id);
  repo.audit.add({ userId: user.id, action: 'login.success', entityType: 'user', entityId: user.id, diff: { ip } });
  return { ok: true, user: repo.users.byId(user.id) };
}
