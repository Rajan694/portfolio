#!/usr/bin/env bash
# Builds every season image the site uses from the five source paintings:
#   {id}.webp        1344x756, the first painting every desktop loads
#   {id}-m.webp      620x756 portrait crop for phones
#   {id}-2560.webp   2560x1440 for wide and high-density screens
#   monsoon-tiny.webp and ../og.jpg (the share image)
# Sources are $SRC/{monsoon,green,flowering,ripe,harvest}.png, cleaned of the Gemini watermark by
# scripts/remove-watermark.mjs. They are 1344x756, so the 2560px copy is a careful 2x upscale
# (lanczos, a light unsharp, then contrast-adaptive sharpening), not new detail. Higher-resolution
# sources with the same names work too: run this again.
#   usage: bash scripts/make-paintings.sh      (needs ffmpeg; SRC defaults to ../paintings)
set -euo pipefail
cd "$(dirname "$0")/.."
SRC="${SRC:-../paintings}"
OUT=public/images/season
FF=(ffmpeg -hide_banner -loglevel error -y)
BASE="scale=1344:756:flags=lanczos"

for id in monsoon green flowering ripe harvest; do
  in="$SRC/$id.png"
  "${FF[@]}" -i "$in" -vf "$BASE" -c:v libwebp -quality 80 -compression_level 6 "$OUT/$id.webp"
  "${FF[@]}" -i "$in" -vf "$BASE,crop=620:756:150:0" -c:v libwebp -quality 78 -compression_level 6 "$OUT/$id-m.webp"
  "${FF[@]}" -i "$in" \
    -vf "scale=2560:1440:flags=lanczos+accurate_rnd+full_chroma_int,unsharp=5:5:0.8:5:5:0,cas=strength=0.4" \
    -c:v libwebp -quality 80 -compression_level 6 -preset picture "$OUT/$id-2560.webp"
  echo "$id: $(stat -c %s "$OUT/$id.webp") / $(stat -c %s "$OUT/$id-m.webp") / $(stat -c %s "$OUT/$id-2560.webp") bytes"
done

"${FF[@]}" -i "$SRC/monsoon.png" -vf "scale=24:-1" -c:v libwebp -quality 50 "$OUT/monsoon-tiny.webp"
"${FF[@]}" -i "$SRC/monsoon.png" -vf "scale=1200:-1,crop=1200:630:0:20" -q:v 4 public/images/og.jpg
echo "monsoon-tiny.webp and og.jpg done"
