#!/usr/bin/env bash
# Builds the background plates (sky, hills and far fields, without the big tree) from the five source paintings.
# The rice, water, letters and mango branch in front of them are drawn live in WebGL.
#   usage: bash scripts/make-plates.sh      (needs ffmpeg; SRC defaults to ../paintings/plates)
set -euo pipefail
cd "$(dirname "$0")/.."
SRC=${SRC:-../paintings/plates}
OUT=public/images/plates
mkdir -p "$OUT"
for id in monsoon green flowering ripe harvest; do
  # four of the paintings share a small speck above the hills
  spot="delogo=x=1034:y=277:w=16:h=16,"; [ "$id" = monsoon ] && spot=""
  ffmpeg -v error -y -i "$SRC/$id.png" -vf "${spot}crop=2560:1080:0:0" -c:v libwebp -quality 80 -compression_level 6 "$OUT/$id.webp"
  ffmpeg -v error -y -i "$SRC/$id.png" -vf "${spot}crop=1178:1080:691:0" -c:v libwebp -quality 78 -compression_level 6 "$OUT/$id-m.webp"
done
ls -la "$OUT"
