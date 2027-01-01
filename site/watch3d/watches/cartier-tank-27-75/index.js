// The Cartier Tank 27.75 mm wide in the versions Cartier sells (models.js), by default the Tank Louis Cartier large in rose gold, ref. WGTA0346: what the stage needs to
// know about it. How it is built is shared by the Tank's widths (site/watch3d/families/tank/); its measures are in dims.js.
import { tank } from '../../families/tank/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cartier-tank-27-75',
  crystal: 'mineral',
  label: '3D model of a rectangular watch in gold or platinum with Roman numerals on a dial of fine rays, blue hands and a stone in its crown, on an alligator strap. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Cartier Tank Louis Cartier, ref. WGTA0346.',
  // moved so that the whole watch, in its largest version, is in the picture
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 182, target: [-2.1, 2, -20] },
    side: { dir: [1, 0.06, 0.03], dist: 191, target: [0.2, 0, -25.6] },
    back: { dir: [0.6, 0.1, -0.79], dist: 193, target: [-2.5, -0.4, -22] },
    clasp: { dir: [0.12, -0.16, -1], dist: 191, target: [0.6, 0.4, -20] },
  },
  flat: { outline: size.outline(models[0]) },     // the flat dial shows the whole case and is not cut to a circle
  options: { axes, models },
};

export const build = tank(size, models);
