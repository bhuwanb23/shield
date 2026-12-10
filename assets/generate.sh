#!/usr/bin/env sh
# SHIELD — export every assets/src/*.svg to assets/images/*.png.
# Requires an installed Chromium-based browser (Chromium, Chrome, or Edge).
#
#   sh ./assets/generate.sh
set -eu

DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
OUT="$DIR/images"
mkdir -p "$OUT"

if command -v chromium >/dev/null 2>&1; then BROWSER=chromium
elif command -v chromium-browser >/dev/null 2>&1; then BROWSER=chromium-browser
elif command -v google-chrome >/dev/null 2>&1; then BROWSER=google-chrome
elif command -v microsoft-edge >/dev/null 2>&1; then BROWSER=microsoft-edge
else
  echo "No Chromium-based browser found; install chromium, chrome, or edge." >&2
  exit 1
fi

count=0
for svg in "$DIR"/src/*.svg; do
  [ -e "$svg" ] || continue
  name=$(basename "$svg" .svg)
  dims=$(sed -n '1s/.*width="\([0-9]*\)" height="\([0-9]*\)".*/\1 \2/p' "$svg")
  set -- $dims
  width=$1
  height=$2
  "$BROWSER" --headless --disable-gpu --hide-scrollbars --no-first-run \
    --no-default-browser-check --force-device-scale-factor=2 \
    --screenshot="$OUT/$name.png" --window-size="$width,$height" "file://$svg" \
    >/dev/null 2>&1
  count=$((count + 1))
  echo "  $name.svg -> $name.png (${width}x${height} @2x)"
done
echo "Exported $count PNGs to $OUT"
