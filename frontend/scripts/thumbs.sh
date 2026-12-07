#!/usr/bin/env sh
# Builds WebP versions of every project photo:
#   public/projects/<slug>/<name>.jpeg -> public/sm/<slug>/<name>.webp      (320px, phone grids)
#                                      -> public/thumbs/<slug>/<name>.webp  (520px wide, cards and grids)
#                                      -> public/large/<slug>/<name>.webp   (up to 1600px, lightbox)
#                                      -> public/mid/<slug>/<name>.webp     (1024px, covers)
# Needs libvips (`vips`). Existing files are kept; pass -f to rebuild all.
set -eu
cd "$(dirname "$0")/../public"
force=${1:-}
make() { # <src> <out> <width> <quality>
  if [ "$force" != "-f" ] && [ -e "$2" ]; then return; fi
  mkdir -p "$(dirname "$2")"
  vips thumbnail "$1" "$2[Q=$4,strip,effort=5]" "$3" --size down 2>/dev/null
  echo "$2"
}
for src in projects/*/*.jpeg projects/*/*.jpg; do
  [ -e "$src" ] || continue
  rel=${src#projects/}
  make "$src" "sm/${rel%.*}.webp" 320 66
  make "$src" "thumbs/${rel%.*}.webp" 520 68
  make "$src" "mid/${rel%.*}.webp" 1024 70
  make "$src" "large/${rel%.*}.webp" 1600 72
done

# photo sizes, so pages can reserve space before images load
out=../src/data/photo-sizes.json
{
  printf '{\n'
  first=1
  for src in projects/*/*.jpeg projects/*/*.jpg; do
    [ -e "$src" ] || continue
    rel=${src#projects/}
    w=$(vipsheader -f width "$src" 2>/dev/null); h=$(vipsheader -f height "$src" 2>/dev/null)
    [ $first = 1 ] || printf ',\n'
    first=0
    printf '  "%s": [%s, %s]' "${rel%.*}" "$w" "$h"
  done
  printf '\n}\n'
} > "$out"
echo "$out"
