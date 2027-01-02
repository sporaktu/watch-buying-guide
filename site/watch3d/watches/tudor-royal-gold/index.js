// The Tudor Royal 40 mm in every version Tudor sells (models.js), by default in steel and yellow gold with the champagne dial,
// ref. M2840D1A3-0002: what the stage needs to know about it. How it is built is shared by the Royal's sizes
// (site/watch3d/families/tudor-royal/); its measurements are in dims.js.
import { royal } from '../../families/tudor-royal/build.js';
import { size } from './dims.js';
import { axes, models, reimagined } from './models.js';

export const about = {
  id: 'tudor-royal-gold',
  label: '3D model of a watch in steel, or in steel and yellow gold, with the day at 12, the date at 3, a notched bezel and an integrated five-link bracelet. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Tudor Royal 40 mm, ref. M2840D1A3-0002.',
  // The clasp hangs 7.5 mm towards 6, so these two views look a little lower than the stage's own; otherwise the bottom of
  // the bracelet sits behind the buttons.
  views: {
    side: { dir: [1, 0.06, 0.03], dist: 188, target: [0, -3, -19] },
    clasp: { dir: [0.12, -0.16, -1], dist: 172, target: [0, -5, -30] },
  },
  options: { axes, models, reimagined },
};

export const build = royal(size, [...models, ...reimagined], { apart: true });
