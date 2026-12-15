set -eu
cd trailer
name="$1"
ffmpeg -y -loglevel error -i "Monsoon-Night-$name.mp4" -i work/tease.wav -vf "select='lt(n,240)+between(n,2040,2279)+between(n,2880,2999)+between(n,4824,5003)+between(n,5280,5399)',setpts=N/(60*TB),format=yuv420p" -r 60 -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 16 -c:a aac -b:a 256k -movflags +faststart -t 15 "Teaser-$name.mp4"
