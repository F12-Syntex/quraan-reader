import React from 'react';
import { Composition } from 'remotion';
import { loadFonts } from './fonts';
import { Main, MainProps } from './Main';
import { FPS, TOTAL } from './timeline';

loadFonts();

const defaultProps: MainProps = { sfx: true };

export const RemotionRoot: React.FC = () => (
  <Composition id="HifzPromo" component={Main} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} defaultProps={defaultProps} />
);
