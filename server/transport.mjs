// Transport security decided per request, never from NODE_ENV alone:
//  - a request is HTTPS when the socket is TLS, or (behind TRUST_PROXY hops) the
//    proxy says X-Forwarded-Proto: https;
//  - cookies are Secure (and carry the __Secure- prefix) on every request except
//    plain http to localhost / 127.0.0.1 / ::1 (local development);
//  - HSTS and CSP upgrade-insecure-requests are sent on HTTPS responses only.
// INSECURE_DEV_COOKIES=1 drops Secure for other plain-http development hosts
// (a LAN address); it is ignored when NODE_ENV=production.
import { HSTS, withUpgrade, REPORTING_ENDPOINTS } from './security-headers.mjs';

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

export function hostName(hostHeader) {
  const h = String(hostHeader || '').trim().toLowerCase();
  if (h.startsWith('[')) return h.slice(0, h.indexOf(']') + 1);
  return h.split(':')[0];
}
export const isLoopbackHost = (hostHeader) => LOOPBACK.has(hostName(hostHeader)) || /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostName(hostHeader));

export function requestIsHttps(req, trustProxyHops = 0) {
  if (req.socket?.encrypted) return true;
  if (trustProxyHops > 0) {
    const xfp = String(req.headers['x-forwarded-proto'] || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    return xfp.length > 0 && xfp[xfp.length - 1] === 'https';
  }
  return false;
}

// force: true / false overrides (tests); undefined = decide from the request.
export function cookieSecure(req, { force, trustProxyHops = 0, env = process.env } = {}) {
  if (force === true || force === false) return force;
  if (requestIsHttps(req, trustProxyHops)) return true;
  if (isLoopbackHost(req.headers.host)) return false;
  if (env.INSECURE_DEV_COOKIES === '1' && env.NODE_ENV !== 'production') return false;
  return true;
}

// Cookie helpers bound to one request. `name(base)` is the wire name (prefixed when Secure);
// a cookie with a Path cannot use __Host-, so __Secure- is the strongest prefix here.
export function cookieJar(req, { force, trustProxyHops, sameSite = 'Strict', defaultPath = '/' } = {}) {
  const secure = cookieSecure(req, { force, trustProxyHops });
  const name = (base) => (secure ? `__Secure-${base}` : base);
  const set = (base, value, { path = defaultPath, maxAge } = {}) => `${name(base)}=${value}; Path=${path}; HttpOnly; SameSite=${sameSite}${secure ? '; Secure' : ''}${maxAge != null ? `; Max-Age=${maxAge}` : ''}`;
  return { secure, name, set, clear: (base, path = defaultPath) => set(base, '', { path, maxAge: 0 }), read: (cookies, base) => cookies[name(base)] };
}

// Applied once per response by server/server.mjs: Reporting-Endpoints everywhere; on HTTPS,
// HSTS plus upgrade-insecure-requests appended to whatever CSP the route sends.
export function decorateResponse(req, res, { trustProxyHops = 0 } = {}) {
  res.setHeader('Reporting-Endpoints', REPORTING_ENDPOINTS);
  if (!requestIsHttps(req, trustProxyHops)) return false;
  res.setHeader('Strict-Transport-Security', HSTS);
  const writeHead = res.writeHead;
  res.writeHead = function patched(status, ...rest) {
    const i = rest.findIndex((x) => x && typeof x === 'object' && !Array.isArray(x));
    if (i !== -1) {
      const headers = { ...rest[i] };
      for (const k of Object.keys(headers)) if (k.toLowerCase() === 'content-security-policy') headers[k] = withUpgrade(String(headers[k]));
      rest[i] = headers;
    } else if (res.hasHeader('content-security-policy')) res.setHeader('Content-Security-Policy', withUpgrade(String(res.getHeader('content-security-policy'))));
    return writeHead.call(this, status, ...rest);
  };
  return true;
}
