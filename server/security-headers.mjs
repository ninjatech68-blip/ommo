// One definition of security headers, used by the local server and emitted by
// the build as Netlify `_headers` and an nginx snippet so every host matches.
// The site has no inline scripts or styles, so CSP needs no 'unsafe-inline'.
//
// Violation reports go to /api/csp-report (server/server.mjs: rate limited, size capped,
// logged without personal data): `report-uri` for Firefox/Safari, `report-to csp` plus the
// Reporting-Endpoints header (REPORTING_ENDPOINTS, set by the Node server) for Chromium.
export const CSP_REPORT_PATH = '/api/csp-report';
export const REPORTING_ENDPOINTS = `csp="${CSP_REPORT_PATH}"`;
export const CSP_REPORTING = [`report-uri ${CSP_REPORT_PATH}`, 'report-to csp'];

export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "media-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...CSP_REPORTING,
].join('; ');

// upgrade-insecure-requests only where the page itself is served over HTTPS: on
// http://127.0.0.1 it would send every asset request to https and break local use.
export const withUpgrade = (csp) => (/upgrade-insecure-requests/.test(csp) ? csp : `${csp}; upgrade-insecure-requests`);

// Trusted Types (final round B1, security re-audit #5), report-only for now. Enforcing
// `require-trusted-types-for 'script'` would break these string sinks, which are in files other squads own:
//   src/assets/js/forms.js   status.innerHTML = '' (x2), list.innerHTML = ''      -> replaceChildren()
//   server/admin-assets/admin.js  note.innerHTML = '<p>…', list.innerHTML = '', li.innerHTML = '<span…'  -> DOM building
// (ui.js no longer injects a script element, 15 Oct 2026.) Violations are reported to /api/csp-report
// (directive "require-trusted-types-for"). Once the sinks are fixed, move TRUSTED_TYPES into CSP and ADMIN_CSP
// with `trusted-types 'none'`.
export const TRUSTED_TYPES = "require-trusted-types-for 'script'";
export const CSP_TRUSTED_TYPES_REPORT_ONLY = [TRUSTED_TYPES, ...CSP_REPORTING].join('; ');

export const SECURITY_HEADERS = {
  'Content-Security-Policy': CSP,
  'Content-Security-Policy-Report-Only': CSP_TRUSTED_TYPES_REPORT_ONLY,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

export const HSTS = 'max-age=31536000; includeSubDomains';

// Added only where the site is served over HTTPS (not on http://localhost). The build spreads
// these over SECURITY_HEADERS for static hosts (_headers, nginx), which always serve HTTPS.
export const HTTPS_ONLY_HEADERS = {
  'Strict-Transport-Security': HSTS,
  'Content-Security-Policy': withUpgrade(CSP),
};
