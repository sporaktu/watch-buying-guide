// The Cartier Tank 22 mm wide in the versions Cartier sells (models.js), by default the Tank Must small on its steel bracelet, ref. WSTA0107:
// what the stage needs to know about it. How it is built is shared by the Tank's widths (site/watch3d/families/tank/); its measures are in
// dims.js.
import { tank } from '../../families/tank/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cartier-tank-22',
  label: '3D model of a small rectangular steel watch with Roman numerals, blue hands and a blue stone in its crown, on a steel bracelet or a leather strap. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Cartier Tank Must, ref. WSTA0107.',
  // moved so that the whole watch, in its largest version, is in the picture
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 167, target: [-1.5, 1.7, -20.2] },
    back: { dir: [0.6, 0.1, -0.79], dist: 176, target: [-3, -0.3, -22.3] },
  },
  flat: { outline: size.outline(models[0]) },     // the flat dial shows the whole case and is not cut to a circle
  options: { axes, models },
};

export const build = tank(size, models);
