// The Cartier Tank 27 mm wide in the versions Cartier sells (models.js), by default the Tank Française medium in steel, ref. WSTA0105: what the stage needs to
// know about it. How it is built is shared by the Tank's widths (site/watch3d/families/tank/); its measures are in dims.js.
import { tank } from '../../families/tank/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cartier-tank-27',
  label: '3D model of a rectangular steel watch with raised Roman numerals, two blue hands and a blue stone in its seven-sided crown, on a steel bracelet. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Cartier Tank Française, ref. WSTA0105.',
  // moved so that the whole watch, in its largest version, is in the picture
  views: {
    back: { dir: [0.6, 0.1, -0.79], dist: 165, target: [-1.4, -0.5, -21.1] },
  },
  flat: { outline: size.outline(models[0]) },     // the flat dial shows the whole case and is not cut to a circle
  options: { axes, models },
};

export const build = tank(size, models);
