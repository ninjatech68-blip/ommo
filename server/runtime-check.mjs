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
