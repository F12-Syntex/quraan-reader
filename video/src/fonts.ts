// Bundled Inter (public/fonts, SIL OFL) under a film-only family name, so the render never falls
// back to a system copy. Rendering waits for all three weights.
import { cancelRender, continueRender, delayRender, staticFile } from 'remotion';

const FACES = [
  { file: 'fonts/Inter-Regular.otf', weight: '400' },
  { file: 'fonts/Inter-Medium.otf', weight: '500' },
  { file: 'fonts/Inter-SemiBold.otf', weight: '600' },
];

let loaded: Promise<void> | null = null;
export const loadFonts = () => {
  if (loaded || typeof document === 'undefined') return;
  const handle = delayRender('Loading FilmInter', { timeoutInMilliseconds: 120000 });
  loaded = Promise.all(
    FACES.map(async ({ file, weight }) => {
      const face = new FontFace('FilmInter', `url(${staticFile(file)})`, { weight, style: 'normal' });
      await face.load();
      document.fonts.add(face);
    }),
  )
    .then(() => continueRender(handle))
    .catch((err) => cancelRender(err));
};
