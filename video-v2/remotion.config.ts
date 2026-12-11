import { Config } from '@remotion/cli/config';

// PNG intermediates: the Arabic glyph edges and the tint marks stay exact (JPEG softened coloured strokes in v1 tests).
Config.setVideoImageFormat('png');
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer('angle');
Config.setConcurrency(3);
// 4K source clips: give OffthreadVideo frame extraction time under parallel rendering.
Config.setDelayRenderTimeoutInMilliseconds(180000);
Config.setColorSpace('bt709');
Config.setOffthreadVideoCacheSizeInBytes(2 * 1024 * 1024 * 1024);
