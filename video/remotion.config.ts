import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer('angle');
Config.setConcurrency(4);
// Big 2x/4x textures: give asset loads time under parallel rendering.
Config.setDelayRenderTimeoutInMilliseconds(120000);
// Tag and convert as BT.709 (HD); the default BT.601 tagging shifted the paper colour by 2 levels.
Config.setColorSpace('bt709');
