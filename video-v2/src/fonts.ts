// Bundled Inter (public/fonts, SIL OFL) under a film-only family name; rendering waits for both faces.
// The delayRender is taken when the root first renders, not at module load: a handle taken at module
// load can be dropped by Remotion's own module init (no-react.mjs resets the handle list), and its
// timer then fires after 118 s even though the fonts loaded (seen on the first full render).
import { useState } from 'react';
import { cancelRender, continueRender, delayRender, staticFile } from 'remotion';

const FACES = [
  { file: 'fonts/Inter-Regular.otf', weight: '400' },
  { file: 'fonts/Inter-SemiBold.otf', weight: '600' },
];

let loaded: Promise<void> | null = null;
const loadOnce = () => {
  if (!loaded) {
    loaded = Promise.all(
      FACES.map(async ({ file, weight }) => {
        const face = new FontFace('FilmInter', `url(${staticFile(file)})`, { weight, style: 'normal' });
        await face.load();
        document.fonts.add(face);
      }),
    ).then(() => undefined);
  }
  return loaded;
};

/** Call once at the top of the root component. */
export const useFilmFonts = () => {
  useState(() => {
    if (typeof document === 'undefined') return null;
    const handle = delayRender('Loading FilmInter', { timeoutInMilliseconds: 60000 });
    loadOnce().then(() => continueRender(handle)).catch((err) => cancelRender(err));
    return handle;
  });
};
