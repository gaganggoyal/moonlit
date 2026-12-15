#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
src=../previews/zombies/reel
ffmpeg -loglevel error -y -framerate 30 -i "$src/%03d.jpg" -f s16le -ar 44100 -ac 2 -i "$src/storm.pcm" -vf "fade=in:0:6,fade=out:261:9,format=yuv420p" -af "afade=t=in:d=0.12,afade=t=out:st=8.6:d=0.4" -c:v libx264 -preset veryfast -crf 17 -c:a aac -b:a 192k -movflags +faststart captures/Monsoon-Night-Zombies.mp4
ffprobe -loglevel error -show_entries stream=codec_name,width,height,duration,nb_frames captures/Monsoon-Night-Zombies.mp4
