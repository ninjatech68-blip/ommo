// Start-up assertion on the Node.js runtime (engineering audit P0-3, security audit #15).
// The code needs node:sqlite unflagged and the Node 24 behaviour it was tested on, so a
// wrong runtime fails at once with a clear message instead of at the first import or query.
//
//   import { assertRuntime } from './runtime-check.mjs';
//   assertRuntime();                       // exits with code 1 on an unsupported runtime
//
// Supported range: >=24.11 <25 (the same as "engines" in package.json and .nvmrc 24.21.0).
// OMMO_SKIP_NODE_CHECK=1 turns the exit into a warning (for trying a newer Node on purpose).

export const NODE_RANGE = { min: [24, 11, 0], belowMajor: 25, text: '>=24.11 <25' };

const parse = (v) => String(v).replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
const cmp = (a, b) => { for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) - (b[i] || 0); return 0; };

// { ok, version, message } for a version string (default: this process).
export function checkRuntime(version = process.versions.node, range = NODE_RANGE) {
  const v = parse(version);
  const ok = cmp(v, range.min) >= 0 && v[0] < range.belowMajor;
  return { ok, version, message: ok ? `Node ${version} (supported: ${range.text})` : `Unsupported Node.js ${version}: this project needs ${range.text} (see .nvmrc). Put Node 24 first on PATH (nvm use / fnm use, or the portable install in README.md "Run it") and try again.` };
}

// Exits the process on an unsupported runtime unless OMMO_SKIP_NODE_CHECK=1. Returns the check result.
export function assertRuntime({ version = process.versions.node, env = process.env, exit = (code) => process.exit(code), log = console } = {}) {
  const r = checkRuntime(version);
  if (r.ok) return r;
  if (env.OMMO_SKIP_NODE_CHECK === '1') { log.warn?.(`[runtime] ${r.message} Continuing because OMMO_SKIP_NODE_CHECK=1.`); return r; }
  log.error?.(`[runtime] ${r.message}`);
  exit(1);
  return r;
}

// ---------------------------------------------------------------- production secrets
// Production refuses to start without these (final round B1, security re-audit #1): a missing
// session secret would otherwise fall back to a key generated and stored in the same database,
// so a copy of the database would let anyone forge admin or partner session cookies.
// Development keeps the generated fallbacks (nothing to set for `npm run dev`).
export const REQUIRED_PRODUCTION_SECRETS = ['DOWNLOAD_SECRET', 'ADMIN_SESSION_SECRET', 'PARTNER_SESSION_SECRET'];
export const SECRET_MIN = 32;
// Values that look like a placeholder, not a generated key.
const PLACEHOLDER = /^(?:change|replace|placeholder|example|your[-_ ]|<)/i;

// Why a secret value is not acceptable, or '' when it is.
export function secretProblem(value) {
  const v = String(value ?? '');
  if (!v) return 'is not set';
  if (v.length < SECRET_MIN) return `is shorter than ${SECRET_MIN} characters`;
  if (new Set(v).size < 10) return 'is too repetitive (fewer than 10 different characters)';
  if (PLACEHOLDER.test(v)) return 'looks like a placeholder';
  return '';
}

// Returns a list of problems ("ADMIN_SESSION_SECRET is not set"); empty means the start-up may continue.
export function checkProductionSecrets(env = process.env) {
  const out = [];
  for (const k of REQUIRED_PRODUCTION_SECRETS) { const p = secretProblem(env[k]); if (p) out.push(`${k} ${p}`); }
  // One key reused for two purposes: a leak of one is a leak of both.
  const set = REQUIRED_PRODUCTION_SECRETS.map((k) => env[k]).filter(Boolean);
  if (new Set(set).size !== set.length) out.push('DOWNLOAD_SECRET, ADMIN_SESSION_SECRET and PARTNER_SESSION_SECRET must all be different');
  return out;
}

// Exits in production when a required secret is missing or weak. Returns the problems found.
export function assertProductionSecrets({ env = process.env, exit = (code) => process.exit(code), log = console } = {}) {
  if (env.NODE_ENV !== 'production') return [];
  const problems = checkProductionSecrets(env);
  if (!problems.length) return problems;
  for (const p of problems) log.error?.(`[security] ${p}.`);
  log.error?.(`[security] Refusing to start in production. Set each secret to ${SECRET_MIN}+ random characters: node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))" (docs/backend/RUNBOOK.md §7.1).`);
  exit(1);
  return problems;
}
