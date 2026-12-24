#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p .export 导出
out="导出/五月天 5525 - 开场 + OAOA - 1080p60 双侧字幕.mp4"
test ! -e "$out" || { echo "$out already exists"; exit 1; }
stage="${STAGE:-.export/stage.mkv}"
if [ "$stage" = .export/stage.mkv ] && [ ! -s "$stage" ]; then
    node tools/export/render.mjs
fi
python3 tools/export/captions.py
opts=(-an -c:v libx264 -preset fast -crf 14 -pix_fmt yuv420p -profile:v high -level:v 4.2 -g 120 -maxrate 52M -bufsize 62M -x264-params aq-mode=3:aq-strength=0.85 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -color_range tv -video_track_timescale 60000)
if [ ! -s .export/opening.mp4 ]; then
ffmpeg -nostdin -hide_banner -loglevel warning -stats -y -i media/opening.mp4 -vf 'fps=60,setsar=1' -frames:v 5729 "${opts[@]}" .export/opening.mp4
fi
ffmpeg -nostdin -loglevel warning -stats -y -i "$stage" -f concat -safe 0 -i .export/strips.ffconcat \
  -filter_complex "$(cat tools/export/overlay.txt)" -map '[v]' -r 60 -fps_mode cfr -frames:v 18031 "${opts[@]}" .export/lyrics.mp4
for part in opening:5729 lyrics:18031; do
  frames=$(ffprobe -v error -select_streams v -show_entries stream=nb_frames -of csv=p=0 ".export/${part%:*}.mp4")
  test "$frames" = "${part#*:}" || { echo "Check $part, got $frames"; exit 1; }
done
printf 'ffconcat version 1.0\nfile opening.mp4\nduration 95.483333\nfile lyrics.mp4\n' > .export/montage.ffconcat
ffmpeg -v warning -nostdin -y -f concat -safe 0 -i .export/montage.ffconcat -i media/live.m4a \
  -map 0:v:0 -map 1:a:0 -c copy -map_metadata -1 -metadata title="五月天 5525 · 开场 + OAOA" -metadata artist=五月天 \
  -video_track_timescale 60000 -movflags +faststart .export/final.mp4
mv .export/final.mp4 "$out"
