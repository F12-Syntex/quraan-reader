#!/bin/sh
# Raise a render's foley track to a web level with one fixed gain (REVIEW P3-11): measure integrated
# loudness and true peak (EBU R128), then apply gain = target - measured, lowered if needed so the true
# peak stays at or below -1.5 dBTP. One constant gain keeps every transient where it was.
# Usage: sh scripts/loudness.sh in.mp4 out.mp4 [-21]   (video stream copied; in.mp4 is removed)
set -e
TARGET=${3:--21}
M=$(ffmpeg -hide_banner -nostats -i "$1" -vn -af ebur128=peak=true -f null - 2>&1 | tail -n 14)
I=$(echo "$M" | awk '/^ *I:/ {print $2; exit}')
TP=$(echo "$M" | awk '/^ *Peak:/ {print $2; exit}')
G=$(awk -v t="$TARGET" -v i="$I" -v p="$TP" 'BEGIN { g = t - i; if (p + g > -1.5) g = -1.5 - p; printf "%.2f", g }')
echo "loudness $1: I $I LUFS, true peak $TP dBTP -> gain $G dB"
ffmpeg -v error -y -i "$1" -map 0 -c:v copy -af "volume=${G}dB" -c:a aac -b:a 192k -movflags +faststart "$2"
rm -f "$1"
