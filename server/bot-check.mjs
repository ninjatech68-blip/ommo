// Self-hosted bot check for public POST forms (no third party).
//
// Layers, cheapest first (see server/leads.mjs and server/partner.mjs):
//   1. Honeypot field (bots fill it; the lead is discarded).
//   2. Time trap (fillMs measured in the browser; fast or missing = flagged for review).
//   3. Proof of work: the server issues an HMAC-signed, short-lived challenge
//      (GET /api/pow?for=lead|partner); the browser finds a nonce such that
//      SHA-256("<challenge>:<nonce>") starts with `difficulty` zero bits
//      (~65k hashes at the default 16 bits: ~100-300 ms on a mid laptop) and
//      sends "<challenge>:<nonce>" in the `pow` field. Each challenge is
//      accepted once. The cost is trivial for one visitor and adds up fast for
//      a flood, which also hits the per-IP and site-wide limits.
//   4. Optional external adapter (Turnstile or reCAPTCHA), enabled by env only
//      (BOT_CHECK_PROVIDER + BOT_CHECK_SECRET). The client widget must then be
//      added and the CSP widened by whoever enables it; it is off by default.
//
// Visitors without JavaScript cannot solve the challenge. Their submissions
// are still accepted, but flagged for review and held to a stricter rate limit
// (never silently dropped).
import { createHmac, createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const POW_DEFAULT_DIFFICULTY = 16;
export const POW_TTL_MS = 30 * 60 * 1000;     // a long form (RFP) can stay open a while
const PURPOSES = { lead: 'l', partner: 'p' };

// Leading zero bits of a buffer.
export function leadingZeroBits(buf) {
  let n = 0;
  for (const byte of buf) { if (byte === 0) { n += 8; continue; } return n + Math.clz32(byte) - 24; }
  return n;
}

// Challenge: v1.<purpose>.<exp base36>.<difficulty>.<random 12 hex>.<sig 16 base64url>
// (46 ASCII characters, so "<challenge>:<nonce>" fits one SHA-256 block on the client).
export function createPow({ secret = randomBytes(32), difficulty = POW_DEFAULT_DIFFICULTY, ttlMs = POW_TTL_MS, now = () => Date.now(), maxTracked = 200000 } = {}) {
  const d = Math.max(4, Math.min(28, Math.round(Number(difficulty) || POW_DEFAULT_DIFFICULTY)));
  const used = new Map();   // challenge id -> expiry (single use)
  const sign = (body) => createHmac('sha256', secret).update(body).digest('base64url').slice(0, 16);
  const prune = () => { const t = now(); for (const [k, exp] of used) if (exp <= t) used.delete(k); };
  let lastPrune = 0;

  return {
    name: 'pow',
    difficulty: d,
    issue(purpose = 'lead') {
      const p = PURPOSES[purpose];
      if (!p) throw new Error(`unknown purpose ${purpose}`);
      const exp = now() + ttlMs;
      const body = `v1.${p}.${exp.toString(36)}.${d}.${randomBytes(6).toString('hex')}`;
      return { challenge: `${body}.${sign(body)}`, difficulty: d, expiresAt: exp };
    },
    // token = "<challenge>:<nonce>". Returns { ok, reason }. reason: missing | malformed |
    // signature | purpose | expired | replayed | work.
    check(purpose, token) {
      if (token == null || token === '') return { ok: false, reason: 'missing' };
      const s = String(token);
      if (s.length > 120) return { ok: false, reason: 'malformed' };
      const m = /^(v1\.([a-z])\.([0-9a-z]{1,11})\.(\d{1,2})\.([0-9a-f]{12}))\.([A-Za-z0-9_-]{16}):(\d{1,12})$/.exec(s);
      if (!m) return { ok: false, reason: 'malformed' };
      const [, body, p, exp36, dStr, , sig] = m;
      const a = Buffer.from(sign(body)); const b = Buffer.from(sig);
      if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, reason: 'signature' };
      if (PURPOSES[purpose] !== p) return { ok: false, reason: 'purpose' };
      const exp = parseInt(exp36, 36);
      const t = now();
      if (!(exp > t) || exp > t + ttlMs + 60000) return { ok: false, reason: 'expired' };
      if (Number(dStr) < d) return { ok: false, reason: 'work' };   // issued before a difficulty increase
      if (leadingZeroBits(createHash('sha256').update(s).digest()) < Number(dStr)) return { ok: false, reason: 'work' };
      const id = body;
      if (used.has(id)) return { ok: false, reason: 'replayed' };
      if (t - lastPrune > 60000 || used.size >= maxTracked) { prune(); lastPrune = t; }
      if (used.size >= maxTracked) return { ok: false, reason: 'busy' };   // memory bound under a flood
      used.set(id, exp);
      return { ok: true, reason: null };
    },
    // Reference solver (tests, QA scripts and server-side tools; the browser has its own in forms.js).
    solve(challenge) {
      for (let n = 0; n < 1e9; n++) {
        const token = `${challenge}:${n}`;
        if (leadingZeroBits(createHash('sha256').update(token).digest()) >= Number(challenge.split('.')[3])) return token;
      }
      return null;
    },
    get tracked() { return used.size; },
  };
}

// ---------------------------------------------------------------- optional external adapters
// fetchImpl is injectable for tests. Both return { ok, score }.
export function createTurnstileVerifier({ secret, fetchImpl = globalThis.fetch, endpoint = 'https://challenges.cloudflare.com/turnstile/v0/siteverify', timeoutMs = 5000 }) {
  if (!secret) throw new Error('Turnstile needs a secret');
  return {
    name: 'turnstile',
    async verify(token, ip) {
      if (!token) return { ok: false, score: 0 };
      try {
        const body = new URLSearchParams({ secret, response: String(token).slice(0, 2048), ...(ip ? { remoteip: ip } : {}) });
        const r = await fetchImpl(endpoint, { method: 'POST', body, signal: AbortSignal.timeout(timeoutMs) });
        const j = await r.json();
        return { ok: !!j.success, score: j.success ? 1 : 0 };
      } catch { return { ok: false, score: 0, error: 'unreachable' }; }
    },
  };
}

export function createRecaptchaVerifier({ secret, minScore = 0.5, fetchImpl = globalThis.fetch, endpoint = 'https://www.google.com/recaptcha/api/siteverify', timeoutMs = 5000 }) {
  if (!secret) throw new Error('reCAPTCHA needs a secret');
  return {
    name: 'recaptcha',
    async verify(token, ip) {
      if (!token) return { ok: false, score: 0 };
      try {
        const body = new URLSearchParams({ secret, response: String(token).slice(0, 4096), ...(ip ? { remoteip: ip } : {}) });
        const r = await fetchImpl(endpoint, { method: 'POST', body, signal: AbortSignal.timeout(timeoutMs) });
        const j = await r.json();
        const score = typeof j.score === 'number' ? j.score : j.success ? 1 : 0;
        return { ok: !!j.success && score >= minScore, score };
      } catch { return { ok: false, score: 0, error: 'unreachable' }; }
    },
  };
}

// The lead verifier used by handleLead: verify({ pow, token }, ip) ->
//   { ok: false }                      a proof was sent and is wrong, expired or replayed: refuse (422, retry)
//   { ok: true, verified: true }       a valid proof (PoW, or the external token)
//   { ok: true, verified: false }      no proof at all (no JavaScript): accept, flag for review, stricter limit
export function createLeadVerifier({ pow, external = null, purpose = 'lead' }) {
  if (!pow) throw new Error('a proof-of-work verifier is required');
  return {
    name: external ? `pow+${external.name}` : 'pow',
    pow,
    async verify({ pow: proof, token } = {}, ip) {
      let reason = 'missing';
      if (proof) {
        const r = pow.check(purpose, proof);
        if (r.ok) return { ok: true, verified: true, score: 1, method: 'pow' };
        reason = r.reason;
      }
      if (external && token) {
        const r = await external.verify(token, ip);
        if (r.ok) return { ok: true, verified: true, score: r.score, method: external.name };
        return { ok: false, verified: false, score: r.score || 0, reason: 'external' };
      }
      if (reason !== 'missing') return { ok: false, verified: false, score: 0, reason };
      return { ok: true, verified: false, score: 0, reason };
    },
  };
}

// Build the verifier from the environment. BOT_CHECK=mock selects the always-pass verifier
// (local development only): production refuses to start with it (assertProductionVerifier).
export function verifierFromEnv(env = process.env, { mock } = {}) {
  if (env.BOT_CHECK === 'mock' && mock) return mock;
  const pow = createPow({ secret: env.POW_SECRET || randomBytes(32), difficulty: env.POW_DIFFICULTY || POW_DEFAULT_DIFFICULTY });
  let external = null;
  const provider = String(env.BOT_CHECK_PROVIDER || '').toLowerCase();
  if (provider === 'turnstile' && env.BOT_CHECK_SECRET) external = createTurnstileVerifier({ secret: env.BOT_CHECK_SECRET });
  if (provider === 'recaptcha' && env.BOT_CHECK_SECRET) external = createRecaptchaVerifier({ secret: env.BOT_CHECK_SECRET, minScore: Number(env.BOT_CHECK_MIN_SCORE || 0.5) });
  return createLeadVerifier({ pow, external });
}

// Production must have a real verifier. The self-hosted proof of work counts.
export function assertProductionVerifier(verifier) {
  if (!verifier || verifier.name === 'mock' || !verifier.pow) throw new Error('No bot verifier is active (BOT_CHECK=mock or none). Production needs the self-hosted proof of work (the default) or an external adapter.');
  return true;
}
