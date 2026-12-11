#!/bin/sh
# Remux a render with complete BT.709 colour tags (Remotion sets only the matrix).
# Usage: sh scripts/tag-bt709.sh in.mp4 out.mp4   (stream copy, the picture is not re-encoded; in.mp4 is removed)
set -e
ffmpeg -v error -y -i "$1" -map 0 -c copy \
  -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart "$2"
rm -f "$1"
