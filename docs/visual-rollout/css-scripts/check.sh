#!/bin/sh
# CSS consolidation: one regression pass. Production build (:4183 baseline vs :4184 candidate) on a representative page set,
# then the review build (:4185 vs :4186) on four pages including the /__review/ status page.
#   sh check.sh [--full]   --full: every page and the in-between widths
export MSYS_NO_PATHCONV=1 PATH="/c/Users/Piyush.Sharma/tools/node-v24.21.0-win-x64:$PATH"
cd "$(dirname "$0")/../../.."
SD=docs/visual-rollout/css-scripts/style-diff.mjs
REP="/ /how-we-work/ /what-we-do/ /what-we-do/campaign-operations/ /what-we-do/omnichannel-activation/ /eventops/ /ai/ /who-we-serve/ /who-we-serve/pharmaceuticals/ /who-we-serve/animal-health/ /case-studies/ /case-studies/oncology-co-commercialized-launch/ /case-studies/mid-year-vendor-transition/ /about/ /contact/ /rfp/ /trust/ /cookies/ /partner-access/ /thanks/ /404.html"
if [ "$1" = "--full" ]; then node $SD http://127.0.0.1:4183 http://127.0.0.1:4184; else node $SD http://127.0.0.1:4183 http://127.0.0.1:4184 --quick $REP; fi
node $SD http://127.0.0.1:4185 http://127.0.0.1:4186 --quick / /contact/ /case-studies/oncology-co-commercialized-launch/ /__review/
