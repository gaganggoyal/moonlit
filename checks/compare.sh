#!/bin/sh
set -eu
for item in "$@";do
 current=${item%:*}
 target=${item#*:}
 ffmpeg -loglevel error -y -i "../astra-pack/reference/$target" -i "captures/$current.png" -filter_complex '[0:v]scale=720:405,setsar=1[l];[1:v]scale=720:405,setsar=1[r];[l][r]hstack=inputs=2' -frames:v 1 "captures/$current-side.png"
done
