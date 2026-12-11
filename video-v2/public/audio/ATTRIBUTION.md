# Audio attribution

Six files are copied unchanged from the video-shotcraft skill library
(`assets/audio/sfx/`). Source: Mixkit, under the Mixkit Sound Effects Free License
(free for commercial use, no attribution required). Recorded as in the library's ATTRIBUTION.md.

| File | Library path | Mixkit title | URL |
|---|---|---|---|
| `paper-move-quick.mp3` | `sfx/paper/` | Paper quick movement | https://assets.mixkit.co/active_storage/sfx/2380/2380-preview.mp3 |
| `paper-page-turn.mp3` | `sfx/paper/` | Page turn single | https://assets.mixkit.co/active_storage/sfx/1104/1104-preview.mp3 |
| `pencil-write-short-gain.mp3` (the library's `pencil-write-short.mp3` with +19.6 dB gain, re-encoded 128 kbit/s, so the film never needs a volume above 1) | `sfx/text/` | Short pencil writing | https://assets.mixkit.co/active_storage/sfx/2376/2376-preview.mp3 |
| `pencil-write-trim.mp3` (the first 0.40 s of `pencil-write-short-gain.mp3`, 0.14 s fade-out; the film uses this one) | `sfx/text/` | Short pencil writing | https://assets.mixkit.co/active_storage/sfx/2376/2376-preview.mp3 |
| `switch-tap.mp3` | `sfx/ui/` | On or off light switch tap | https://assets.mixkit.co/active_storage/sfx/2585/2585-preview.mp3 |
| `switch-light.mp3` | `sfx/ui/` | Light switch sound | https://assets.mixkit.co/active_storage/sfx/2579/2579-preview.mp3 |
| `switch-click-quick.mp3` | `sfx/ui/` | Quick switch click | https://assets.mixkit.co/active_storage/sfx/2582/2582-preview.mp3 |

Measured (48 kHz stereo decode, highest sample of either channel): peak level and peak lag after the file start, used by `src/timeline.ts`.

| File | Length | Peak | Peak lag |
|---|---|---|---|
| paper-move-quick | 0.90 s | -1.5 dB | 12.7 f |
| paper-page-turn | 0.45 s | -3.4 dB | 4.3 f |
| pencil-write-short-gain | 0.97 s | -3.8 dB | onset 0.2 f (sustained scratch; peak at 13.2 f) |
| pencil-write-trim | 0.43 s | -3.8 dB | onset 0.2 f (first stroke only) |
| switch-tap | 1.11 s | -0.6 dB | 0.1 f |
| switch-light | 0.17 s | -10.8 dB | 1.9 f |
| switch-click-quick | 1.04 s | -0.1 dB | 0.4 f |
