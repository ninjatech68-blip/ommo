// Continuous-integration run (engineering audit P0-2): the gate before a change is committed or deployed.
//
//   npm run ci                 syntax -> unit + security -> production build (isolated) -> restore drill
//                              -> admin e2e -> admin a11y -> offer-scroll e2e -> SBOM -> npm audit
//   npm run ci:full            the same plus the full public QA suite (tests/qa.mjs, Chrome + Edge)
//   node scripts/ci.mjs [--qa] [--no-e2e] [--keep]
//
// Everything is isolated: the build goes to .out-ci/ (deleted afterwards unless --keep) with an empty
// throwaway DATA_DIR, each browser suite gets a free port and its own data folder, and nothing reads or
// writes dist/ or local-data/. npm audit only warns when the registry cannot be reached (offline).
// Env: CHROME (path to Chrome for the browser suites), CI_AUDIT_LEVEL (default high).
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertRuntime } from '../server/runtime-check.mjs';

assertRuntime();
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = new Set(process.argv.slice(2));
const OUT = 'ci';
const SITE = `.out-${OUT}`;
const CHROME = process.env.CHROME || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome');
const steps = [];
// Every build in the run (CI build, the admin e2e build and its publishes) shares one compression cache.
process.env.OMMO_CACHE_DIR ||= join(ROOT, '.cache', 'compress');

const freePort = () => new Promise((res, rej) => { const s = createServer(); s.unref(); s.on('error', rej); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); }); });
function sh(cmd, args, { env = {}, shell = false } = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'], shell, windowsHide: true });
    let out = '';
    const add = (d) => { out += d; process.stdout.write(d); };
    child.stdout.on('data', add); child.stderr.on('data', add);
    child.on('error', (e) => resolve({ code: -1, out: out + String(e) }));
    child.on('close', (code) => resolve({ code, out }));
  });
}
async function step(name, fn, { warnOnly = false } = {}) {
  console.log(`\n=== ${name}`);
  const t0 = Date.now();
  let r;
  try { r = await fn(); } catch (e) { r = { code: 1, note: e.message }; }
  const ok = r.code === 0;
  steps.push({ name, status: ok ? 'pass' : r.skipped ? 'skip' : warnOnly || r.warn ? 'warn' : 'FAIL', ms: Date.now() - t0, note: r.note || '' });
  return ok;
}
const node = (args, env) => sh(process.execPath, args, { env });

const sources = () => ['server', 'src', 'src/lib', 'src/templates', 'scripts', 'tests', 'tools']
  .flatMap((d) => (existsSync(join(ROOT, d)) ? readdirSync(join(ROOT, d)).filter((f) => f.endsWith('.mjs')).map((f) => `${d}/${f}`) : []));

const data = mkdtempSync(join(tmpdir(), 'ommo-ci-'));
try {
  await step('syntax (node --check)', async () => {
    const files = sources();
    const bad = [];
    let next = 0;
    const worker = async () => { while (next < files.length) { const f = files[next++]; const r = await sh(process.execPath, ['--check', f]); if (r.code !== 0) bad.push(f); } };
    await Promise.all(Array.from({ length: 8 }, worker));
    return bad.length ? { code: 1, note: bad.join(', ') } : { code: 0, note: `${files.length} files` };
  });
  await step('unit + security tests', () => node(['--test', 'tests/*.test.mjs']));
  const built = await step('production build (--production --allow-placeholders, isolated)', () => node(['src/build.mjs', '--production', '--allow-placeholders'], { OMMO_OUT: OUT, OMMO_OUT_DIR: '', CONTENT_DIR: '', CONTENT_SOURCE: 'files', DATA_DIR: data, MEDIA_DIR: join(data, 'media')}));
  await step('restore drill', () => node(['scripts/restore-drill.mjs']));
  const e2e = !argv.has('--no-e2e');
  const chromeOk = existsSync(CHROME);
  const browser = (name, fn) => step(name, async () => {
    if (!e2e) return { code: 1, skipped: true, note: '--no-e2e' };
    if (!chromeOk) return { code: 1, note: `Chrome not found at ${CHROME} (set CHROME)` };
    return fn();
  });
  await browser('admin + partner e2e', async () => node(['tests/admin-e2e.mjs'], { E2E_PORT: String(await freePort()), CHROME }));
  await browser('admin + partner accessibility (axe, reflow, keyboard, session)', async () => node(['tests/admin-a11y.mjs'], { A11Y_PORT: String(await freePort()), CHROME }));
  await browser('offer-scroll e2e', async () => (built ? node(['tests/offer-scroll-e2e.mjs', SITE], { E2E_PORT: String(await freePort()), CHROME }) : { code: 1, note: 'no build' }));
  // qa.mjs checks review-only pages (/design-system/, /__review/), so it runs on a review build.
  if (argv.has('--qa')) {
    const review = await step('review build for QA (isolated)', () => node(['src/build.mjs'], { OMMO_OUT: `${OUT}-review`, OMMO_OUT_DIR: '', CONTENT_DIR: '', CONTENT_SOURCE: 'files', DATA_DIR: data, MEDIA_DIR: join(data, 'media') }));
    await browser('public QA suite (qa.mjs)', async () => (review ? node(['tests/qa.mjs'], { QA_SITE_DIR: `${SITE}-review`, QA_PORT: String(await freePort()) }) : { code: 1, note: 'no review build' }));
  }
  await step('SBOM (CycloneDX, reports/sbom.json)', () => node(['scripts/sbom.mjs']));
  await step('npm audit', async () => {
    const level = process.env.CI_AUDIT_LEVEL || 'high';
    const npm = process.env.npm_execpath;
    const r = npm ? await node([npm, 'audit', `--audit-level=${level}`]) : await sh('npm', ['audit', `--audit-level=${level}`], { shell: true });
    if (r.code === 0) return { code: 0, note: `no ${level}+ advisories` };
    if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|network|offline|audit endpoint returned an error/i.test(r.out)) return { code: 1, warn: true, note: 'registry unreachable (offline): skipped' };
    return { code: 1, note: `advisories at ${level} or above` };
  });
} finally {
  rmSync(data, { recursive: true, force: true });
  if (!argv.has('--keep')) for (const d of [SITE, `${SITE}.private`, `${SITE}-review`, `${SITE}-review.private`]) rmSync(join(ROOT, d), { recursive: true, force: true });
}

console.log('\n=== CI summary');
for (const s of steps) console.log(`${s.status.padEnd(5)} ${s.name.padEnd(64)} ${(s.ms / 1000).toFixed(1).padStart(6)} s  ${s.note}`);
const failed = steps.filter((s) => s.status === 'FAIL');
console.log(failed.length ? `\nCI FAILED: ${failed.map((s) => s.name).join(', ')}` : '\nCI passed.');
process.exit(failed.length ? 1 : 0);
