// One definition of security headers, used by the local server and emitted by
// the build as Netlify `_headers` and an nginx snippet so every host matches.
// The site has no inline scripts or styles, so CSP needs no 'unsafe-inline'.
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
].join('; ');

export const SECURITY_HEADERS = {
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

// Added only where the site is served over HTTPS (not on http://localhost).
export const HTTPS_ONLY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};
