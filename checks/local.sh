#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if [ ! -d node_modules/playwright-core ] && [ -d ../../jellyK/node_modules/playwright-core ]; then
 export PLAYWRIGHT_CORE="$(cd ../../jellyK/node_modules/playwright-core && pwd)"
fi
if [ "$1" = "packaged" ]; then
 export PORT=4173
 shift
fi
if [ "$1" = "series" ]; then
 export PORT=4173
 shift
 for zone in "$@"; do
  for preset in High Medium Low; do
   node checks/chrome.mjs "16-$zone-$preset" "mode=$zone&skip&bench&quality=$preset" 100 measure
  done
 done
 exit
fi
if [ "$1" = "release" ]; then
 node checks/chrome.mjs 09-polish "" 750 polish
 node checks/chrome.mjs 09-touch "" 320 phone
 node checks/chrome.mjs 09-backup "" 300 failure
 exit
fi
if [ "$1" = "presets" ]; then
 for preset in High Medium Low; do
  node checks/chrome.mjs "08-$preset" "bench&quality=$preset&skip" 100 bench
 done
else
 exec node checks/chrome.mjs "$@"
fi
