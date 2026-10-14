// HTTP helpers shared by the admin (server/admin.mjs) and the partner portal
// (server/partner.mjs): strict headers, cookie parsing and form bodies.
import { SECURITY_HEADERS, CSP_REPORTING } from './security-headers.mjs';

export const ADMIN_CSP = ["default-src 'self'", "script-src 'self'", "style-src 'self'", "img-src 'self' data:", "font-src 'self'", "connect-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'", ...CSP_REPORTING].join('; ');
export const ADMIN_HEADERS = {
  ...SECURITY_HEADERS,
  'Content-Security-Policy': ADMIN_CSP,
  'Cache-Control': 'no-store',
  Pragma: 'no-cache',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'same-origin',
};

export function parseCookies(header) {
  const out = Object.create(null);
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i < 1) continue;
    const k = part.slice(0, i).trim();
    if (!(k in out)) out[k] = part.slice(i + 1).trim();
  }
  return out;
}

// application/x-www-form-urlencoded body -> { key: value | [values] } (prototype keys dropped).
export function readForm(req, limit = 512 * 1024) {
  return new Promise((resolve, reject) => {
    if (Number(req.headers['content-length'] || 0) > limit) { req.resume(); return reject(Object.assign(new Error('too large'), { status: 413 })); }
    let size = 0; let over = false; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > limit) over = true; else if (!over) chunks.push(c); });
    req.on('end', () => {
      if (over) return reject(Object.assign(new Error('too large'), { status: 413 }));
      const out = Object.create(null);
      if (!String(req.headers['content-type'] || '').includes('application/x-www-form-urlencoded')) return resolve(out);
      for (const [k, v] of new URLSearchParams(Buffer.concat(chunks).toString('utf8'))) {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
        out[k] = out[k] === undefined ? v : [].concat(out[k], v);
      }
      resolve(out);
    });
    req.on('error', reject);
  });
}
export const one = (v) => (Array.isArray(v) ? v[v.length - 1] : v ?? '').toString();
export const many = (v) => (v == null ? [] : [].concat(v)).map(String);
