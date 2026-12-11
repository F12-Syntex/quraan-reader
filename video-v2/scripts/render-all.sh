#!/bin/sh
# Render the four deliverables into out/. Needs the final clips in public/clips (npm run clips).
#   sh scripts/render-all.sh [main|vertical|all]
set -e
cd "$(dirname "$0")/.."
WHAT=${1:-all}
mkdir -p out .cache
echo '{"sfx":false}' > .cache/silent.json
render() { # comp out props
  npx remotion render src/index.ts "$1" "out/.raw-$2" --codec h264 --crf 16 --x264-preset slow --audio-codec aac --audio-bitrate 192k --concurrency 2 $3
  sh scripts/tag-bt709.sh "out/.raw-$2" "out/$2"
}
if [ "$WHAT" = main ] || [ "$WHAT" = all ]; then
  render HifzV2 hifz-reader-v2.mp4 ""
  render HifzV2 hifz-reader-v2-silent.mp4 "--props=.cache/silent.json --muted"
fi
if [ "$WHAT" = vertical ] || [ "$WHAT" = all ]; then
  render HifzV2Vertical hifz-reader-v2-vertical.mp4 ""
  render HifzV2Vertical hifz-reader-v2-vertical-silent.mp4 "--props=.cache/silent.json --muted"
fi
ls -l out/*.mp4
