#!/bin/sh
# Container entrypoint: prepare /data (DATA_DIR), then run the command (default: the server).
set -eu
cd /app
node scripts/container-init.mjs
exec "$@"
