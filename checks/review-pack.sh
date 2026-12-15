#!/bin/sh
# Keep a single isolated Chrome process in the foreground. Avoid competing for GPU time.
set -eu
cd "$(dirname "$0")/.."
street='mode=street&study&skip&clean&watch&quality=High'
sh checks/local.sh packaged runtime "$street&bench" 40 runtime
sh checks/local.sh packaged after "$street" 40 upgrade
sh checks/local.sh packaged upgrade-qa 'mode=roof&skip&quality=High' 50 upgrade-qa
sh checks/local.sh packaged modern 'quality=High' 50 modern
