#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
street='mode=street&study&skip&quality=High'
sh checks/local.sh packaged street-live "$street" 40 street-live
sh checks/local.sh packaged walk "$street" 40 walk
sh checks/local.sh packaged steady-street "$street&clean&watch" 40 steady-street
sh checks/local.sh packaged market-clip "$street&clean" 40 market-clip
