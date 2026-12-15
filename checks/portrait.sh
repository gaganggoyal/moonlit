#!/bin/sh
set -eu
for section in 0-22 22-48 48-64 64-74 74-90;do
 first=${section%-*}
 last=${section#*-}
 name=vertical-$section
 if [ ! -s "trailer/work/$name.json" ];then
  sh checks/local.sh "$name" "film&mode=roof&clean&quality=High&noInset&portrait&from=$first&to=$last" 40 film
 fi
done
cat trailer/work/vertical-0-22.h264 trailer/work/vertical-22-48.h264 trailer/work/vertical-48-64.h264 trailer/work/vertical-64-74.h264 trailer/work/vertical-74-90.h264 >trailer/work/portrait.h264
sh checks/export.sh portrait
