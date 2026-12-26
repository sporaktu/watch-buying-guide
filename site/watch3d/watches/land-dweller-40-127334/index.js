// The Rolex Land-Dweller 40 in every version Rolex sells without stones (models.js), by default in Oystersteel and white gold, ref. 127334-0001:
// what the stage needs to know about it. How it is built is shared by both sizes (site/watch3d/families/land-dweller/); its measurements are in
// dims.js.
import { landDweller } from '../../families/land-dweller/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'land-dweller-40-127334',
  label: '3D model of a watch in steel with a white gold fluted bezel, in Everose gold or in platinum, with a honeycomb dial, a magnified date at 3 and a flat bracelet that runs into the case. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate. Scroll or pinch to zoom in.',
  caption: 'After the Rolex Land-Dweller 40, ref. 127334.',
  // the stage's own places cut the band off: it stands further out behind the case than most
  flat: { outline: size.round() },     // the flat dial is cut to the bezel, so that the case's notches do not show as specks at its rim
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 180, target: [0, 3.5, -11] },
    back: { dir: [0.6, 0.1, -0.79], dist: 196, target: [-8, 0, -17] },
    side: { dir: [1, 0.06, 0.03], dist: 190, target: [0, 0, -22] },
  },
  options: { axes, models },
};

export const build = landDweller(size, models);
