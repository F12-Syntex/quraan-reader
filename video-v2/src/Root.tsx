import React from 'react';
import { Composition } from 'remotion';
import { useFilmFonts } from './fonts';
import { Main, type MainProps } from './Main';
import { FPS, TOTAL, VTOTAL } from './timeline';
import { Vertical, type VerticalProps } from './Vertical';

export const RemotionRoot: React.FC = () => {
  useFilmFonts();
  return (
  <>
    <Composition id="HifzV2" component={Main} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} defaultProps={{ sfx: true } as MainProps} />
    <Composition id="HifzV2Vertical" component={Vertical} durationInFrames={VTOTAL} fps={FPS} width={1080} height={1920} defaultProps={{ sfx: true } as VerticalProps} />
  </>
  );
};
