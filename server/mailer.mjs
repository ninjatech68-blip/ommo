// Minimal SMTP client (node:net / node:tls, no third-party code) for lead alerts.
//
//   const mailer = createMailer(mailerConfigFromEnv());   // null config -> not configured
//   await mailer.send({ to: 'inbox@example.com', subject: 'New lead', text: '...' });
//
// Env: SMTP_HOST, SMTP_PORT (587), SMTP_USER, SMTP_PASS, SMTP_FROM,
//      SMTP_SECURE=1 (implicit TLS, default when the port is 465),
//      SMTP_ALLOW_INSECURE=1 (allow a relay without STARTTLS, e.g. a local relay on port 25),
//      SMTP_TLS_REJECT_UNAUTHORIZED=0 (accept a self-signed certificate; avoid in production).
// Without TLS (STARTTLS or implicit) nothing is sent unless SMTP_ALLOW_INSECURE=1,
// so credentials and lead references never cross the network in clear text by accident.
import net from 'node:net';
import tls from 'node:tls';
import { randomBytes } from 'node:crypto';
import { hostname } from 'node:os';

export const EMAIL_RE = /^[^\s@<>()",;:\\[\]]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
export const validEmail = (s) => typeof s === 'string' && s.length <= 254 && EMAIL_RE.test(s);

export function mailerConfigFromEnv(env = process.env) {
  if (!env.SMTP_HOST) return null;
  const port = Number(env.SMTP_PORT || 587);
  return {
    host: env.SMTP_HOST,
    port,
    user: env.SMTP_USER || '',
    pass: env.SMTP_PASS || '',
    from: env.SMTP_FROM || '',
    secure: env.SMTP_SECURE === '1' || port === 465,
    allowInsecure: env.SMTP_ALLOW_INSECURE === '1',
    rejectUnauthorized: env.SMTP_TLS_REJECT_UNAUTHORIZED !== '0',
  };
}

// Header values: no CR/LF (header injection); non-ASCII as RFC 2047 encoded words.
const headerValue = (s) => {
  const v = String(s ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, 900);
  return /^[\x20-\x7e]*$/.test(v) ? v : `=?UTF-8?B?${Buffer.from(v, 'utf8').toString('base64')}?=`;
};

export function buildMessage({ from, to, subject, text, date = new Date(), messageId }) {
  const domain = String(from).split('@')[1] || 'localhost';
  const id = messageId || `<${randomBytes(12).toString('hex')}@${domain}>`;
  const body = Buffer.from(String(text ?? '').replace(/\r?\n/g, '\r\n'), 'utf8').toString('base64').replace(/.{1,76}/g, '$&\r\n');
  return [
    `From: ${headerValue(from)}`,
    `To: ${headerValue(to)}`,
    `Subject: ${headerValue(subject)}`,
    `Date: ${date.toUTCString()}`,
    `Message-ID: ${id}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    'Auto-Submitted: auto-generated',
    '',
    body,
  ].join('\r\n');
}

// Line reader for SMTP replies (multi-line "250-..." continuation, final "250 ...").
function replyReader() {
  let buf = ''; let lines = []; const ready = []; const waiting = []; let failure = null;
  const deliver = () => { while (ready.length && waiting.length) waiting.shift().resolve(ready.shift()); };
  return {
    push(chunk) {
      buf += chunk.toString('utf8');
      if (buf.length > 64 * 1024) return this.fail(new Error('SMTP reply too long'));
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).replace(/\r$/, ''); buf = buf.slice(i + 1);
        lines.push(line);
        if (/^\d{3}(?: |$)/.test(line)) { ready.push({ code: Number(line.slice(0, 3)), lines: lines.map((l) => l.slice(4)), text: lines.join(' | ') }); lines = []; }
        else if (!/^\d{3}-/.test(line)) return this.fail(new Error(`Malformed SMTP reply: ${line.slice(0, 80)}`));
      }
      deliver();
    },
    fail(err) { failure ||= err; while (waiting.length) waiting.shift().reject(failure); },
    next() { if (ready.length) return Promise.resolve(ready.shift()); if (failure) return Promise.reject(failure); return new Promise((resolve, reject) => waiting.push({ resolve, reject })); },
  };
}

export function createMailer(cfg, { timeoutMs = 20000, clientName = hostname() || 'localhost' } = {}) {
  const configured = !!(cfg && cfg.host && cfg.from && validEmail(cfg.from));
  const describe = () => (cfg && cfg.host ? `${cfg.host}:${cfg.port}${cfg.secure ? ' (TLS)' : ' (STARTTLS)'}${cfg.user ? ` as ${cfg.user}` : ''}` : 'not configured');

  async function send({ to, subject, text }) {
    if (!configured) throw new Error('Email is not configured (SMTP_HOST and a valid SMTP_FROM are required).');
    if (!validEmail(to)) throw new Error('Invalid recipient address.');
    const ehloName = String(clientName).replace(/[^A-Za-z0-9.-]/g, '') || 'localhost';
    let socket; let reader = replyReader(); let encrypted = !!cfg.secure;
    const attach = (s) => {
      s.setTimeout(timeoutMs, () => { reader.fail(new Error('SMTP timeout')); s.destroy(); });
      s.on('data', (d) => reader.push(d));
      s.on('error', (e) => reader.fail(e));
      s.on('close', () => reader.fail(new Error('SMTP connection closed')));
    };
    const connect = () => new Promise((resolve, reject) => {
      const s = cfg.secure
        ? tls.connect({ host: cfg.host, port: cfg.port, servername: net.isIP(cfg.host) ? undefined : cfg.host, rejectUnauthorized: cfg.rejectUnauthorized !== false }, () => resolve(s))
        : net.connect({ host: cfg.host, port: cfg.port }, () => resolve(s));
      s.once('error', reject);
      s.setTimeout(timeoutMs, () => { s.destroy(); reject(new Error('SMTP connect timeout')); });
    });
    const write = (line) => socket.write(`${line}\r\n`);
    const cmd = async (line, expect, label = line.split(' ')[0]) => {
      if (line != null) write(line);
      const r = await reader.next();
      if (!expect.includes(r.code)) throw new Error(`SMTP ${label} failed: ${r.text.slice(0, 200)}`);
      return r;
    };
    const ehlo = async () => { const r = await cmd(`EHLO ${ehloName}`, [250]); return r.lines.slice(1).map((l) => l.toUpperCase()); };

    try {
      socket = await connect();
      attach(socket);
      await cmd(null, [220], 'greeting');
      let caps = await ehlo();
      if (!encrypted && caps.some((c) => c === 'STARTTLS' || c.startsWith('STARTTLS '))) {
        await cmd('STARTTLS', [220]);
        socket.removeAllListeners('data'); socket.removeAllListeners('close'); socket.removeAllListeners('error'); socket.setTimeout(0);
        reader = replyReader();
        socket = await new Promise((resolve, reject) => {
          const t = tls.connect({ socket, servername: net.isIP(cfg.host) ? undefined : cfg.host, rejectUnauthorized: cfg.rejectUnauthorized !== false }, () => resolve(t));
          t.once('error', reject);
        });
        attach(socket);
        encrypted = true;
        caps = await ehlo();
      }
      if (!encrypted && !cfg.allowInsecure) throw new Error('The SMTP server does not offer STARTTLS. Set SMTP_SECURE=1 for implicit TLS, or SMTP_ALLOW_INSECURE=1 for a trusted local relay.');
      if (cfg.user) {
        const auth = caps.find((c) => c.startsWith('AUTH ') || c.startsWith('AUTH=')) || '';
        if (/\bPLAIN\b/.test(auth)) {
          await cmd(`AUTH PLAIN ${Buffer.from(`\0${cfg.user}\0${cfg.pass}`, 'utf8').toString('base64')}`, [235], 'AUTH PLAIN');
        } else if (/\bLOGIN\b/.test(auth)) {
          await cmd('AUTH LOGIN', [334]);
          await cmd(Buffer.from(cfg.user, 'utf8').toString('base64'), [334], 'AUTH LOGIN (user)');
          await cmd(Buffer.from(cfg.pass, 'utf8').toString('base64'), [235], 'AUTH LOGIN (password)');
        } else throw new Error('The SMTP server offers neither AUTH PLAIN nor AUTH LOGIN.');
      }
      await cmd(`MAIL FROM:<${cfg.from}>`, [250], 'MAIL FROM');
      await cmd(`RCPT TO:<${to}>`, [250, 251], 'RCPT TO');
      await cmd('DATA', [354]);
      // Dot-stuffing: a line starting with "." gets another "." (the body is base64, the headers are ours).
      const msg = buildMessage({ from: cfg.from, to, subject, text }).replace(/(^|\r\n)\./g, '$1..');
      socket.write(`${msg}\r\n.\r\n`);
      const done = await cmd(null, [250], 'message');
      try { write('QUIT'); await reader.next(); } catch { /* server may close first */ }
      return { ok: true, response: done.text.slice(0, 200) };
    } finally {
      socket?.destroy();
    }
  }
  return { configured, describe, send };
}
