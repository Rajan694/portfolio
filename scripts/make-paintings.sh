#!/usr/bin/env bash
# Builds the 2560px season paintings for wide and high-density screens.
# The source paintings are 1344x756, so this is a careful 2x upscale (lanczos, a light unsharp,
# then contrast-adaptive sharpening), not new detail. If you get higher-resolution sources,
# put them in SRC with the same names and run this again.
#   usage: bash scripts/make-paintings.sh
set -euo pipefail
cd "$(dirname "$0")/.."
SRC="${SRC:-..}"
OUT=public/images/season

declare -A FILES=(
  [monsoon]="Gemini_Generated_Image_68b33ff875ea6bfb.png"
  [green]="Gemini_Generated_Image_68b33ff875ea6bfb (1).png"
  [flowering]="Gemini_Generated_Image_68b33ff875ea6bfb (2).png"
  [ripe]="Gemini_Generated_Image_68b33ff875ea6bfb (3).png"
  [harvest]="Gemini_Generated_Image_68b33ff875ea6bfb (4).png"
)

for id in monsoon green flowering ripe harvest; do
  ffmpeg -hide_banner -loglevel error -y -i "$SRC/${FILES[$id]}" \
    -vf "scale=2560:1440:flags=lanczos+accurate_rnd+full_chroma_int,unsharp=5:5:0.8:5:5:0,cas=strength=0.4" \
    -c:v libwebp -quality 80 -compression_level 6 -preset picture "$OUT/$id-2560.webp"
  echo "$OUT/$id-2560.webp $(stat -c %s "$OUT/$id-2560.webp") bytes"
done
