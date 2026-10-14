#!/usr/bin/env bash
# Read-only security probes used for docs/audit-2026-10/03-security.md.
# Safe against the live server: only GET/HEAD/OPTIONS/TRACE/PUT (refused with 405) and
# POSTs that are refused before any side effect (cross-site, missing login token, no session).
# Usage: bash docs/audit-2026-10/scripts/security-live-probes.sh [base-url]
B="${1:-http://127.0.0.1:4173}"

echo "### Response headers"
for u in / /admin/login /partner-access/ /partner/login /api/leads /assets/site.e2ee2fa481.css /healthz; do
  echo "== GET $u"; curl -s -D - -o /dev/null -H 'Accept-Encoding: br' "$B$u"
done

t(){ printf '%-58s ' "$1 $2"; curl -s -o /dev/null -w '%{http_code} loc=%{redirect_url} size=%{size_download}\n' --path-as-is "${@:3}" -X "$1" "$B$2"; }
echo "### Traversal, encoding, CRLF, auth gates, methods"
t GET '/../../package.json'
t GET '/%2e%2e/%2e%2e/package.json'
t GET '/assets/..%2f..%2fpackage.json'
t GET '/%2e%2e%5cpackage.json'
t GET '/_redirects.json'
t GET '/.git/config'
t GET '/.well-known/security.txt'
t GET '/_headers'
t GET '/%E0%A4%A'
t GET '//evil.example/'
t GET '/x%0d%0aSet-Cookie:%20a=b'
t GET '/admin/preview/'
t GET '/admin/preview/..%2f..%2foco.db'
t GET '/admin/leads'
t GET '/admin/leads.csv'
t GET '/admin/media/aaaaaaaaaaaaaaaaaaaaaaaa'
t GET '/partner/'
t GET '/partner/r/1'
t GET '/api/download/x?exp=9999999999999&sig=00'
t GET '/admin-assets/../server/auth.mjs'
t POST '/admin/leads/0000000000000000/delete'
t POST '/admin/login' -H 'Content-Type: application/x-www-form-urlencoded' --data 'email=a@b.c&password=x'
t POST '/api/leads' -H 'Origin: https://evil.example' -H 'Content-Type: application/json' --data '{}'
t POST '/api/leads' -H 'Sec-Fetch-Site: cross-site' --data '{}'
t POST '/partner/login' -H 'Sec-Fetch-Site: cross-site' --data 'username=a&password=b'
t TRACE '/'
t OPTIONS '/api/leads'
t PUT '/'
echo "### 416 response (security headers?)"
curl -s -D - -o /dev/null -H 'Range: bytes=999999999-' "$B/assets/media/hero.89f46b2e07.mp4"
echo "### Oversized header"
curl -s -o /dev/null -w '%{http_code}\n' -H "X-Big: $(head -c 20000 /dev/zero | tr '\0' a)" "$B/"
echo "### Host header does not leak into redirects"
curl -s -D - -o /dev/null -H 'Host: evil.example' "$B/what-we-do" | grep -i '^location'
