#!/bin/sh
set -eu
cd "$(dirname "$0")"/../trailer
case "$1" in
sound)
 ffmpeg -y -loglevel error -i work/game.wav -af "loudnorm=I=-14:TP=-1.5:LRA=12:measured_I=-21.17:measured_TP=-2.96:measured_LRA=11.30:measured_thresh=-31.64:offset=1.05" -ar 48000 -ac 2 -c:a pcm_s16le work/mix.wav
 sh ../checks/teaser-sound.sh
 exit;;
landscape) size=1920:1080;name=Landscape;;
portrait) size=1080:1920;name=Portrait;;
esac
ffmpeg -y -loglevel error -fflags +genpts -r 60 -f h264 -i "work/$1.h264" -i work/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart -t 90 "Monsoon-Night-$name-4K.mp4"
ffmpeg -y -loglevel error -i "Monsoon-Night-$name-4K.mp4" -vf "scale=$size:flags=lanczos,setsar=1,format=yuv420p" -c:v h264_videotoolbox -b:v 18M -g 120 -c:a copy -movflags +faststart "Monsoon-Night-$name.mp4" ||
ffmpeg -y -loglevel error -i "Monsoon-Night-$name-4K.mp4" -vf "scale=$size:flags=lanczos,setsar=1,format=yuv420p" -c:v libx264 -preset veryfast -crf 17 -g 120 -c:a copy -movflags +faststart "Monsoon-Night-$name.mp4"
ffmpeg -y -loglevel error -i "Monsoon-Night-$name.mp4" -i work/tease.wav -vf "select='lt(n,240)+between(n,2040,2279)+between(n,2880,2999)+between(n,4824,5003)+between(n,5280,5399)',setpts=N/(60*TB),format=yuv420p" -r 60 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 16 -c:a aac -b:a 256k -movflags +faststart -t 15 "Teaser-$name.mp4"
