#!/bin/sh
# CSS consolidation: rebuild the candidate builds (.out-css production, .out-css-review review mode) from the
# current src/assets/css. Servers on :4184 / :4186 serve them straight from disk, so no restart is needed.
export MSYS_NO_PATHCONV=1 PATH="/c/Users/Piyush.Sharma/tools/node-v24.21.0-win-x64:$PATH"
cd "$(dirname "$0")/../../.."
D="${CSS_DATA_DIR:?set CSS_DATA_DIR to a throwaway folder}"
CONTENT_SOURCE=files DATA_DIR="$D" OMMO_OUT=css node src/build.mjs --production 2>&1 | grep -i -E "warn|error|Built|CSS " | grep -v "^  Note"
CONTENT_SOURCE=files DATA_DIR="$D" OMMO_OUT=css-review node src/build.mjs 2>&1 | grep -i -E "warn|error|Built" | grep -v "^  Note"
