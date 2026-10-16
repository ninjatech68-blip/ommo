#!/bin/sh
# Squad A: rebuild .out-squad-a and run the computed-style diff against the pre-refactor build (:4834).
export PATH="/c/Users/Piyush.Sharma/tools/node-v24.21.0-win-x64:$PATH" MSYS_NO_PATHCONV=1
S="$TEMP/claude/C--Users-Piyush-Sharma/87eec6ca-cb45-4c63-a40a-5ca6e11cb664/scratchpad/squad-a"
CONTENT_SOURCE=files DATA_DIR="$S/data-b" OMMO_OUT=squad-a timeout 120 node src/build.mjs --production 2>&1 | grep -i -E "warn|error|Built"
timeout 580 node docs/final-round/squad-a-scripts/style-diff.mjs http://127.0.0.1:4834 http://127.0.0.1:4832 "$@" 2>&1
