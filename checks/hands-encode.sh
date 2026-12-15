#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
for mode in gesture voice; do
  ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i "../previews/hands-free/hf-clip-$mode/frames.txt" -vf "fps=30,format=yuv420p" -c:v libx264 -preset veryfast -crf 19 -movflags +faststart "captures/hands-$mode.mp4"
  ffprobe -v error -show_entries stream=codec_name,width,height,duration,nb_frames -of default=nw=1 "captures/hands-$mode.mp4"
  ffmpeg -hide_banner -loglevel error -y -i "captures/hands-$mode.mp4" -vf "fps=1/2,scale=448:-1,tile=2x3" -frames:v 1 "../previews/hands-free/$mode-frame-check.jpg"
done
