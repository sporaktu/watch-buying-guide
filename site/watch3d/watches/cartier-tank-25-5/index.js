// The Cartier Tank 25.5 mm wide in the versions Cartier sells (models.js), by default the Tank Must large on its steel bracelet, ref. WSTA0106:
// what the stage needs to know about it. How it is built is shared by the Tank's widths (site/watch3d/families/tank/); its measures are in
// dims.js.
import { tank } from '../../families/tank/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cartier-tank-25-5',
  label: '3D model of a small rectangular steel watch with Roman numerals, blue hands and a blue stone in its crown, on a steel bracelet or a leather strap. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Cartier Tank Must, ref. WSTA0106.',
  // moved so that the whole watch, in its largest version, is in the picture
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 175, target: [-1.9, 1.4, -19.8] },
    back: { dir: [0.6, 0.1, -0.79], dist: 182, target: [-2.3, -0.4, -21.8] },
    clasp: { dir: [0.12, -0.16, -1], dist: 180, target: [0.2, 0.3, -20] },
  },
  flat: { outline: size.outline(models[0]) },     // the flat dial shows the whole case and is not cut to a circle
  options: { axes, models },
};

export const build = tank(size, models);
