#!/bin/sh
set -eu
ffmpeg -y -loglevel error -i work/mix.wav -filter_complex "[0:a]asplit=5[a][b][c][d][e];[a]atrim=start=0:end=4,asetpts=PTS-STARTPTS[a0];[b]atrim=start=34:end=38,asetpts=PTS-STARTPTS[b0];[c]atrim=start=48:end=50,asetpts=PTS-STARTPTS[c0];[d]atrim=start=80.4:end=83.4,asetpts=PTS-STARTPTS[d0];[e]atrim=start=88:end=90,asetpts=PTS-STARTPTS[e0];[a0][b0][c0][d0][e0]concat=n=5:v=0:a=1,afade=t=out:st=14.85:d=0.15[short]" -map "[short]" work/tease.wav
