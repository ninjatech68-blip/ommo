#!/bin/sh
# Pre-commit gate (fast): refuses data and secrets, syntax-checks staged modules, runs the unit and
# security tests. Install once per clone:  npm run hooks:install   (git config core.hooksPath scripts/hooks)
# Skip in an emergency with:  git commit --no-verify   (then run `npm run ci` before anything ships).
set -eu
cd "$(git rev-parse --show-toplevel)"

# Node 24 (.nvmrc): PATH first if it is Node 24, else the portable install named in README.md.
need=$(cut -d. -f1 .nvmrc 2>/dev/null || echo 24)
if [ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || true)" != "$need" ]; then
  for d in "$HOME/tools/node-v$(cat .nvmrc 2>/dev/null)-win-x64" "/c/Users/$USERNAME/tools/node-v$(cat .nvmrc 2>/dev/null)-win-x64"; do
    [ -x "$d/node" ] || [ -x "$d/node.exe" ] && PATH="$d:$PATH" && break
  done
fi
command -v node >/dev/null 2>&1 || { echo "pre-commit: node not found (install Node $(cat .nvmrc))" >&2; exit 1; }
[ "$(node -p 'process.versions.node.split(".")[0]')" = "$need" ] || { echo "pre-commit: Node $need is needed (found $(node -v)); see README.md Run it" >&2; exit 1; }

staged=$(git diff --cached --name-only --diff-filter=ACMR)

# 1. Never commit runtime data, databases, lead files or secrets.
bad=$(printf '%s\n' "$staged" | grep -E '(^|/)(local-data|private|qa-artifacts)/|\.(db|db-wal|db-shm|sqlite|jsonl\.bak|pem|key)$|(^|/)\.env($|\.)' | grep -v '^\.env\.example$' || true)
if [ -n "$bad" ]; then
  echo "pre-commit: refusing to commit data or secret files:" >&2
  printf '  %s\n' $bad >&2
  exit 1
fi
if [ -n "$staged" ] && git diff --cached -U0 -- $staged | grep -E '^\+' | grep -qE 'BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|(ADMIN|PARTNER)_SESSION_SECRET=[A-Za-z0-9+/_-]{16,}|DOWNLOAD_SECRET=[A-Za-z0-9+/_-]{16,}|SMTP_PASS(WORD)?=[^ ]{4,}'; then
  echo "pre-commit: a staged change looks like it contains a secret value. Remove it (secrets come from the environment)." >&2
  exit 1
fi

# 2. Syntax of staged modules.
for f in $(printf '%s\n' "$staged" | grep -E '\.mjs$' || true); do
  [ -f "$f" ] && node --check "$f"
done

# 3. Unit + security tests (about 20 s; the browser suites run in `npm run ci`).
node --test --test-reporter=dot tests/*.test.mjs
