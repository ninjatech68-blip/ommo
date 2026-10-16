// Shared e2e helper (Squad B2, final round): start server/server.mjs on a port that is really ours and
// wait until it is ready, instead of a fixed number of sleeps.
//
//   import { startServer, freePort } from './helpers/serve.mjs';
//   const srv = await startServer({ port: Number(process.env.E2E_PORT) || 0, env: { SITE_DIR, DATA_DIR } });
//   srv.base  // http://127.0.0.1:<port>      srv.log()  // stdout+stderr so far      await srv.stop()
//
// Why: a port picked by listen(0)-then-close can be taken by another process before the server binds it
// (re-audit 07: offer-scroll failed in 1 s on a port clash, with /healthz answered by someone else's
// server). Here the server's own "Local site:" line (printed only after listen succeeds) proves that this
// child holds the port; EADDRINUSE or an early exit retries on a fresh port. Then /healthz is polled until
// it answers 200 or the deadline passes (default 90 s, generous for a loaded machine).
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const freePort = () => new Promise((res, rej) => {
  const s = createServer(); s.unref(); s.on('error', rej);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); });
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function spawnOnce(port, env, deadline) {
  const child = spawn(process.execPath, ['server/server.mjs'], { cwd: ROOT, env: { ...process.env, NODE_ENV: '', ...env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let log = '';
  return new Promise((resolve) => {
    let done = false;
    const finish = (r) => { if (!done) { done = true; clearTimeout(timer); resolve({ ...r, child, log: () => log }); } };
    const onData = (d) => {
      log += d;
      if (/Local site: http:\/\//.test(log)) finish({ bound: true });
      else if (/EADDRINUSE/.test(log)) { child.kill(); finish({ bound: false, clash: true }); }
    };
    child.stdout.on('data', onData); child.stderr.on('data', onData);
    child.on('exit', (code) => finish({ bound: false, clash: /EADDRINUSE/.test(log), code }));
    const timer = setTimeout(() => finish({ bound: false, timeout: true }), Math.max(1000, deadline - Date.now()));
  });
}

export async function startServer({ port = 0, env = {}, timeoutMs = 90000, attempts = 5 } = {}) {
  const deadline = Date.now() + timeoutMs;
  let last = null;
  for (let i = 0; i < attempts && Date.now() < deadline; i++) {
    const p = i === 0 && port ? port : await freePort();
    const r = await spawnOnce(p, env, deadline);
    last = r;
    if (!r.bound) {
      r.child.kill();
      if (r.clash) { console.log(`[serve] port ${p} is in use, trying another`); continue; }
      throw new Error(`server did not start (${r.timeout ? 'timeout' : `exit ${r.code}`}):\n${r.log().slice(-2000)}`);
    }
    const base = `http://127.0.0.1:${p}`;
    // Bound; now wait for readiness.
    let ok = false;
    while (Date.now() < deadline && r.child.exitCode === null) {
      try { const h = await fetch(`${base}/healthz`, { signal: AbortSignal.timeout(5000) }); if (h.ok) { ok = true; break; } } catch { /* not yet */ }
      await sleep(150);
    }
    if (!ok) { r.child.kill(); throw new Error(`server on ${p} never became healthy:\n${r.log().slice(-2000)}`); }
    const stop = async () => {
      if (r.child.exitCode !== null) return;
      const gone = new Promise((res) => r.child.once('exit', res));
      r.child.kill();
      await Promise.race([gone, sleep(5000)]);
    };
    return { port: p, base, child: r.child, log: r.log, stop };
  }
  throw new Error(`no free port after ${attempts} attempts:\n${last?.log?.().slice(-2000) || ''}`);
}

// Poll fn() until it returns a truthy value (or the deadline passes); returns the last value.
export async function until(fn, { timeoutMs = 30000, everyMs = 200 } = {}) {
  const deadline = Date.now() + timeoutMs;
  let v;
  do { try { v = await fn(); } catch { v = undefined; } if (v) return v; await sleep(everyMs); } while (Date.now() < deadline);
  return v;
}

// Proof of work for the public forms, solved WITHOUT blocking the event loop (yields every 2000 hashes).
// A synchronous solve can take seconds on a loaded machine; meanwhile fetch's pooled keep-alive socket
// cannot expire on the client side (its timer is ~3 s, the server's is 5 s), so the next request may be
// written to a socket the server is closing: ECONNRESET (re-audit 07, final-round CI run 5).
export async function solvePow(challenge, difficulty) {
  const { createHash } = await import('node:crypto');
  const lz = (b) => { let n = 0; for (const x of b) { if (x === 0) { n += 8; continue; } return n + Math.clz32(x) - 24; } return n; };
  for (let nonce = 0; ; nonce++) {
    if (lz(createHash('sha256').update(`${challenge}:${nonce}`).digest()) >= difficulty) return `${challenge}:${nonce}`;
    if (nonce % 2000 === 1999) await new Promise((r) => setImmediate(r));
  }
}
