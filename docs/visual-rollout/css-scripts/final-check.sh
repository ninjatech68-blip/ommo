#!/bin/sh
# CSS consolidation: final regression pass over every build mode (baseline vs candidate servers).
export MSYS_NO_PATHCONV=1 PATH="/c/Users/Piyush.Sharma/tools/node-v24.21.0-win-x64:$PATH"
cd "$(dirname "$0")/../../.."
SD=docs/visual-rollout/css-scripts/style-diff.mjs
echo "== production, every page"; node $SD http://127.0.0.1:4183 http://127.0.0.1:4184
echo "== review build (admin preview mode)"; node $SD http://127.0.0.1:4185 http://127.0.0.1:4186 --quick / /how-we-work/ /what-we-do/campaign-operations/ /contact/ /case-studies/ /case-studies/oncology-co-commercialized-launch/ /who-we-serve/pharmaceuticals/ /__review/
echo "== netlify-review copy"; node $SD http://127.0.0.1:4187 http://127.0.0.1:4188 --quick / /contact/ /rfp/ /partner-access/ /case-studies/
echo "== production preview (--allow-placeholders)"; node $SD http://127.0.0.1:4191 http://127.0.0.1:4192 --quick / /contact/ /how-we-work/
