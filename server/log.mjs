// Observability: JSON line logs, an access log, counters, /healthz, /readyz and /metrics
// (engineering audit P0-5, P1-1; security audit #5).
//
//   import { createObservability } from './log.mjs';
//   const obs = createObservability({ dataDir: DATA, getDb: () => handler.backend().repo.db });
//   createHandler({ ..., log: obs.logger });          // app logs become JSON lines with the request id
//   const server = createServer(obs.wrap(handler));   // access log + counters + /healthz /readyz /metrics
//
// Privacy rules (enforced here, tested in tests/sre.test.mjs):
//   - never request or response bodies, query strings, cookies, user agents or referrers;
//   - client addresses only truncated (IPv4 /24, IPv6 /48);
//   - e-mail addresses in any log message are replaced by "[email]".
//
// Log line: {"ts","level","msg", ...fields}. Access line: msg "request" with reqId, method, path
// (no query, max 200 chars), status, ms, bytes, ip (truncated). Levels: debug < info < warn < error
// (LOG_LEVEL, default info). LOG_FORMAT=text prints "ts level msg" for local reading.
//
// Counters (process lifetime, Prometheus text on /metrics):
//   ommo_http_requests_total{class="2xx"|...}       every request, by status class
//   ommo_http_request_duration_seconds              histogram of request latency
//   ommo_leads_total{result="accepted"|"rejected"|"spam"|"rate_limited"}
//   ommo_csrf_rejected_total                        API cross-site 403s + admin CSRF failures (audit log)
//   ommo_publish_total{result="ok"|"failed"}        admin publishes (audit log)
//   ommo_lockouts_total                             accounts locked after failed sign-ins (audit log)
//   ommo_build_info{build_id, release}              1
// /metrics answers loopback callers only, or callers with "Authorization: Bearer $METRICS_TOKEN".
import { AsyncLocalStorage } from 'node:async_hooks';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, statfsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const BUCKETS = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10];

// Truncated client address: a.b.c.0 for IPv4, the first three groups for IPv6.
export function truncateIp(ip) {
  let s = String(ip || '').trim();
  if (!s) return '';
  if (s.startsWith('::ffff:')) s = s.slice(7);
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.\d{1,3}$/.exec(s);
  if (v4) return `${v4[1]}.${v4[2]}.${v4[3]}.0`;
  if (s.includes(':')) {
    const groups = s.split('%')[0].split(':');
    return `${groups.slice(0, 3).map((g) => g || '0').join(':')}::/48`;
  }
  return '';
}
export const redact = (s) => String(s).replace(EMAIL, '[email]');

// Client address behind TRUST_PROXY hops (right-most n of X-Forwarded-For), as in server.mjs.
function clientAddress(req, hops) {
  if (hops > 0) {
    const xff = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean);
    if (xff.length) return xff[Math.max(0, xff.length - hops)];
  }
  return req.socket?.remoteAddress || '';
}
const isLoopback = (a) => /^(127\.|::1$|::ffff:127\.)/.test(String(a || ''));

// A console-like logger that writes one JSON object per line.
export function createLogger({ stream = process.stdout, errStream = process.stderr, level = process.env.LOG_LEVEL || 'info', format = process.env.LOG_FORMAT || 'json', context = () => null, onMessage = () => {}, now = () => new Date() } = {}) {
  const min = LEVELS[level] ?? LEVELS.info;
  const fmtArg = (a) => (a instanceof Error ? a.message : typeof a === 'string' ? a : (() => { try { return JSON.stringify(a); } catch { return String(a); } })());
  const write = (lvl, args, fields = {}) => {
    const err = args.find((a) => a instanceof Error);
    const msg = redact(args.map(fmtArg).join(' ')).slice(0, 4000);
    onMessage(lvl, msg);
    if (LEVELS[lvl] < min) return;
    const ctx = context();
    const rec = { ts: now().toISOString(), level: lvl, msg, ...(ctx?.reqId ? { reqId: ctx.reqId } : {}), ...fields };
    if (err) rec.err = { name: err.name, ...(err.code ? { code: err.code } : {}), stack: redact(String(err.stack || '')).split('\n').slice(0, 8).join('\n') };
    const line = format === 'text' ? `${rec.ts} ${lvl.toUpperCase()} ${msg}${rec.reqId ? ` [${rec.reqId}]` : ''}${fields.status ? ` ${fields.method} ${fields.path} ${fields.status} ${fields.ms}ms` : ''}${err ? `\n${rec.err.stack}` : ''}` : JSON.stringify(rec);
    (LEVELS[lvl] >= LEVELS.warn ? errStream : stream).write(line + '\n');
  };
  return {
    debug: (...a) => write('debug', a), info: (...a) => write('info', a), log: (...a) => write('info', a),
    warn: (...a) => write('warn', a), error: (...a) => write('error', a),
    event: (lvl, msg, fields) => write(lvl, [msg], fields),
  };
}

// Counters: name{labels} -> number.
export function createCounters() {
  const values = new Map();
  const key = (name, labels) => `${name}${labels && Object.keys(labels).length ? `{${Object.entries(labels).map(([k, v]) => `${k}="${String(v).replace(/["\\\n]/g, '_')}"`).join(',')}}` : ''}`;
  return {
    inc(name, labels, by = 1) { const k = key(name, labels); values.set(k, (values.get(k) || 0) + by); },
    get: (name, labels) => values.get(key(name, labels)) || 0,
    entries: () => [...values.entries()],
  };
}

export function createObservability({
  dataDir = process.env.DATA_DIR || join(ROOT, 'local-data'),
  // resolve(), not join(), exactly as server.mjs does: an absolute SITE_DIR (container, systemd) is used
  // as given. join(ROOT, '/data/site') pointed inside the repo, so /readyz reported the site missing.
  dist = process.env.SITE_DIR ? resolve(ROOT, process.env.SITE_DIR) : join(ROOT, 'dist'),
  privateDir = process.env.SITE_DIR ? resolve(ROOT, `${process.env.SITE_DIR}.private`) : join(ROOT, 'private'),
  getDb = () => null,                     // () => DatabaseSync (repo.db); readiness and audit counters
  trustProxyHops = process.env.TRUST_PROXY ? Math.max(0, parseInt(process.env.TRUST_PROXY, 10) || 0) : 0,
  minFreeMb = Number(process.env.READYZ_MIN_FREE_MB || 256),
  metricsToken = process.env.METRICS_TOKEN || '',
  stream, errStream, level, format,
  now = () => Date.now(),
} = {}) {
  const als = new AsyncLocalStorage();
  const counters = createCounters();
  const hist = new Array(BUCKETS.length).fill(0);
  let histSum = 0, histCount = 0;
  const startedAt = now();

  // App log messages that carry a lead outcome (server.mjs logs "[leads] discarded (honeypot)").
  const onMessage = (lvl, msg) => {
    const ctx = als.getStore();
    if (ctx && /^\[leads\] discarded/.test(msg)) ctx.spam = true;
  };
  const logger = createLogger({ stream, errStream, level, format, context: () => als.getStore(), onMessage });

  // Build identity: private build-info.json written by src/build.mjs (cached for 30 s).
  let infoCache = { at: 0, value: null };
  const buildInfo = () => {
    if (now() - infoCache.at < 30000) return infoCache.value;
    let value = null;
    try { value = JSON.parse(readFileSync(join(resolve(privateDir), 'build-info.json'), 'utf8')); } catch { /* none yet */ }
    infoCache = { at: now(), value };
    return value;
  };
  const release = () => {
    try { const r = getDb()?.prepare("SELECT id FROM publish_history WHERE status = 'live' ORDER BY id DESC LIMIT 1").get(); return r ? Number(r.id) : null; } catch { return null; }
  };

  // Audit-log counters since this process started (single source of truth for security events).
  const AUDIT = { 'login.locked': ['ommo_lockouts_total'], 'csrf.rejected': ['ommo_csrf_rejected_total'], publish: ['ommo_publish_total', { result: 'ok' }], 'publish.failed': ['ommo_publish_total', { result: 'failed' }] };
  const auditCounts = () => {
    const out = createCounters();
    for (const [name, labels] of Object.values(AUDIT)) out.inc(name, labels, 0);
    try {
      const rows = getDb()?.prepare(`SELECT action, COUNT(*) AS n FROM audit_log WHERE created_at >= ? AND action IN (${Object.keys(AUDIT).map(() => '?').join(',')}) GROUP BY action`).all(startedAt, ...Object.keys(AUDIT)) || [];
      for (const r of rows) { const [name, labels] = AUDIT[r.action]; out.inc(name, labels, Number(r.n)); }
    } catch { /* database not open yet */ }
    return out;
  };

  async function readiness() {
    const checks = {};
    try { const r = getDb()?.prepare('SELECT 1 AS ok').get(); checks.db = r?.ok === 1 ? 'ok' : 'unavailable'; } catch (e) { checks.db = `error: ${e.code || 'query failed'}`; }
    checks.site = existsSync(join(resolve(dist), 'index.html')) ? 'ok' : 'missing index.html';
    try {
      const st = statfsSync(existsSync(dataDir) ? dataDir : ROOT);
      const freeMb = Math.floor((Number(st.bavail) * Number(st.bsize)) / 1048576);
      checks.disk = freeMb >= minFreeMb ? 'ok' : `low: ${freeMb} MB free (minimum ${minFreeMb})`;
      checks.diskFreeMb = freeMb;
    } catch (e) { checks.disk = `error: ${e.code || 'statfs failed'}`; }
    const ok = checks.db === 'ok' && checks.site === 'ok' && checks.disk === 'ok';
    const info = buildInfo();
    return { ok, checks, build: info?.buildId || null, mode: info?.mode || null, builtAt: info?.builtAt || null, release: release(), uptimeS: Math.round((now() - startedAt) / 1000) };
  }

  function metricsText() {
    const lines = [];
    const all = createCounters();
    for (const [k, v] of counters.entries()) all.inc(k, null, v);
    for (const [k, v] of auditCounts().entries()) all.inc(k, null, v);
    const seen = new Set();
    const HELP = {
      ommo_http_requests_total: 'HTTP requests by status class.',
      ommo_leads_total: 'Lead submissions by result.',
      ommo_csrf_rejected_total: 'Requests refused as cross-site or with a bad CSRF token.',
      ommo_publish_total: 'Admin publishes by result.',
      ommo_lockouts_total: 'Accounts locked after repeated failed sign-ins.',
    };
    for (const [k, v] of all.entries().sort()) {
      const name = k.split('{')[0];
      if (!seen.has(name)) { seen.add(name); lines.push(`# HELP ${name} ${HELP[name] || name}`, `# TYPE ${name} counter`); }
      lines.push(`${k} ${v}`);
    }
    lines.push('# HELP ommo_http_request_duration_seconds Request latency.', '# TYPE ommo_http_request_duration_seconds histogram');
    let cum = 0;
    BUCKETS.forEach((b, i) => { cum += hist[i]; lines.push(`ommo_http_request_duration_seconds_bucket{le="${b}"} ${cum}`); });
    lines.push(`ommo_http_request_duration_seconds_bucket{le="+Inf"} ${histCount}`, `ommo_http_request_duration_seconds_sum ${histSum.toFixed(6)}`, `ommo_http_request_duration_seconds_count ${histCount}`);
    const info = buildInfo();
    lines.push('# HELP ommo_build_info Build and release being served.', '# TYPE ommo_build_info gauge', `ommo_build_info{build_id="${info?.buildId || 'unknown'}",release="${release() ?? 'none'}"} 1`);
    lines.push('# HELP ommo_process_start_time_seconds Process start time.', '# TYPE ommo_process_start_time_seconds gauge', `ommo_process_start_time_seconds ${Math.floor(startedAt / 1000)}`);
    return lines.join('\n') + '\n';
  }

  const sendJson = (res, status, body) => {
    const buf = Buffer.from(JSON.stringify(body));
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': buf.length, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(buf);
  };

  // Count the request when the response is done, and write the access line.
  function finish(req, res, ctx, path) {
    if (ctx.done) return;
    ctx.done = true;
    const ms = Number(process.hrtime.bigint() - ctx.t0) / 1e6;
    const status = res.writableFinished || res.headersSent ? res.statusCode : 499;   // 499: client went away
    counters.inc('ommo_http_requests_total', { class: `${Math.floor(status / 100)}xx` });
    const s = ms / 1000;
    const bi = BUCKETS.findIndex((b) => s <= b);
    if (bi >= 0) hist[bi]++;
    histSum += s; histCount++;
    if (req.method === 'POST' && path === '/api/leads') {
      const result = status === 429 ? 'rate_limited' : ctx.spam ? 'spam' : status < 400 ? 'accepted' : 'rejected';
      counters.inc('ommo_leads_total', { result });
    }
    if (status === 403 && req.method === 'POST' && path.startsWith('/api/')) counters.inc('ommo_csrf_rejected_total');
    if (path === '/healthz' || path === '/readyz' || path === '/metrics') { if (status < 400) return; }
    const lvl = status >= 500 ? 'error' : 'info';
    logger.event(lvl, 'request', { reqId: ctx.reqId, method: req.method, path, status, ms: Math.round(ms * 10) / 10, bytes: Number(res.getHeader?.('content-length')) || undefined, ip: truncateIp(clientAddress(req, trustProxyHops)) || undefined });
  }

  // Wrap the site handler: request id, access log, counters, and the three operational routes.
  function wrap(handler) {
    const wrapped = (req, res) => {
      const given = String(req.headers['x-request-id'] || '');
      const ctx = { reqId: /^[A-Za-z0-9._-]{8,64}$/.test(given) ? given : randomBytes(8).toString('hex'), t0: process.hrtime.bigint(), spam: false, done: false };
      let path = '/';
      try { path = new URL(req.url, 'http://localhost').pathname.slice(0, 200); } catch { path = '(invalid)'; }
      res.setHeader('X-Request-Id', ctx.reqId);
      res.on('finish', () => finish(req, res, ctx, path));
      res.on('close', () => finish(req, res, ctx, path));
      return als.run(ctx, async () => {
        try {
          if (path === '/healthz' || path === '/readyz' || path === '/metrics') {
            if (req.method !== 'GET' && req.method !== 'HEAD') return sendJson(res, 405, { ok: false });
            if (path === '/healthz') { const info = buildInfo(); return sendJson(res, 200, { ok: true, build: info?.buildId || null }); }
            if (path === '/readyz') { const r = await readiness(); return sendJson(res, r.ok ? 200 : 503, r); }
            const auth = String(req.headers.authorization || '');
            const allowed = metricsToken ? auth === `Bearer ${metricsToken}` : isLoopback(req.socket?.remoteAddress) && !req.headers['x-forwarded-for'];
            if (!allowed) return sendJson(res, 404, { ok: false });
            const body = metricsText();
            res.writeHead(200, { 'Content-Type': 'text/plain; version=0.0.4; charset=utf-8', 'Cache-Control': 'no-store' });
            return res.end(body);
          }
          return await handler(req, res);
        } catch (e) {
          logger.error(e);
          if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'server_error' }); else res.end();
        }
      });
    };
    for (const k of Object.keys(handler)) wrapped[k] = handler[k];   // keep handler.close(), .backend(), ...
    return wrapped;
  }

  return { wrap, logger, counters, metricsText, readiness, buildInfo, count: (name, labels) => counters.inc(name, labels) };
}
