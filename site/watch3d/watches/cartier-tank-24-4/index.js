// The Cartier Tank 24.4 mm wide in the versions Cartier sells (models.js), by default the Tank Américaine large in steel, ref. WSTA0083: what the stage needs to
// know about it. How it is built is shared by the Tank's widths (site/watch3d/families/tank/); its measures are in dims.js.
import { tank } from '../../families/tank/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cartier-tank-24-4',
  label: '3D model of a long, curved rectangular watch in steel, gold or platinum with Roman numerals, two hands and a faceted stone in its eight-sided crown, on an alligator strap. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Cartier Tank Américaine, ref. WSTA0083.',
  // moved so that the whole watch, in its largest version, is in the picture
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 182, target: [-1.8, 2.5, -20.4] },
    side: { dir: [1, 0.06, 0.03], dist: 190, target: [0.2, 0.1, -25.8] },
    back: { dir: [0.6, 0.1, -0.79], dist: 194, target: [-4, -0.5, -23.1] },
    clasp: { dir: [0.12, -0.16, -1], dist: 194, target: [-1.2, 0.8, -20.3] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 164, target: [-1.4, -2.6, -25] },
  },
  flat: { outline: size.outline(models[0]) },     // the flat dial shows the whole case and is not cut to a circle
  options: { axes, models },
};

export const build = tank(size, models);
