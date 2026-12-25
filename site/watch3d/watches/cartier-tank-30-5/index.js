// The Cartier Tank 30.5 mm wide in the versions Cartier sells (models.js), by default the Tank Française large, automatic, in steel, ref. WSTA0067: what the stage needs to
// know about it. How it is built is shared by the Tank's widths (site/watch3d/families/tank/); its measures are in dims.js.
import { tank } from '../../families/tank/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cartier-tank-30-5',
  label: '3D model of a rectangular steel watch with raised Roman numerals, a date at 3, three blue hands and a blue stone in its seven-sided crown, on a steel bracelet. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Cartier Tank Française, ref. WSTA0067.',
  // moved so that the whole watch, in its largest version, is in the picture
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 174, target: [-2.9, 2.2, -19.8] },
    side: { dir: [1, 0.06, 0.03], dist: 183, target: [0.2, -0.2, -25] },
    back: { dir: [0.6, 0.1, -0.79], dist: 186, target: [-3.2, -0.7, -22.5] },
    clasp: { dir: [0.12, -0.16, -1], dist: 182, target: [-0.1, 0.8, -20.1] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 162, target: [-1.4, -2.2, -23.9] },
  },
  flat: { outline: size.outline(models[0]) },     // the flat dial shows the whole case and is not cut to a circle
  options: { axes, models },
};

export const build = tank(size, models);
