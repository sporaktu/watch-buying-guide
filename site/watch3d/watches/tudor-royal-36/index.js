// The Tudor Royal 36 mm in the versions Tudor sells (models.js), by default in steel with the silver dial and Roman numerals,
// ref. M2836C1A0-0104: what the stage needs to know about it. How it is built is shared by the Royal's sizes
// (site/watch3d/families/tudor-royal/); its measurements are in dims.js.
import { royal } from '../../families/tudor-royal/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'tudor-royal-36',
  label: '3D model of a watch in steel, or in steel and yellow gold, with the date at 3, a notched or diamond-set bezel and an integrated five-row bracelet. The line under it says which version it shows. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Tudor Royal 36 mm, ref. M2836C1A0-0104.',
  // The clasp hangs 7.6 mm towards 6, so these two views look a little lower than the stage's own, as the 40's do.
  views: {
    side: { dir: [1, 0.06, 0.03], dist: 186, target: [0, -3, -19] },
    clasp: { dir: [0.12, -0.16, -1], dist: 172, target: [0, -5, -31] },
  },
  options: { axes, models },
};

export const build = royal(size, models);
