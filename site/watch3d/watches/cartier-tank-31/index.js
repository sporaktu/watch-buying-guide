// The Cartier Tank 31 mm wide in the versions Cartier sells (models.js), by default the Tank Must extra-large on its steel bracelet, ref. WSTA0053: what the stage needs to
// know about it. How it is built is shared by the Tank's widths (site/watch3d/families/tank/); its measures are in dims.js.
import { tank } from '../../families/tank/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cartier-tank-31',
  label: '3D model of a rectangular steel watch with Roman numerals, a date at 6, three blue hands and a blue stone in its crown, on a steel bracelet or a leather strap. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Cartier Tank Must, ref. WSTA0053.',
  // moved so that the whole watch, in its largest version, is in the picture
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 182, target: [-1.9, 2.4, -20.4] },
    side: { dir: [1, 0.06, 0.03], dist: 191, target: [0.2, -0.2, -27] },
    back: { dir: [0.6, 0.1, -0.79], dist: 194, target: [-3.7, -0.9, -22.9] },
    clasp: { dir: [0.12, -0.16, -1], dist: 191, target: [-0.4, 1.1, -20.2] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 169, target: [-1.4, -2.6, -25.1] },
  },
  flat: { outline: size.outline(models[0]) },     // the flat dial shows the whole case and is not cut to a circle
  options: { axes, models },
};

export const build = tank(size, models);
