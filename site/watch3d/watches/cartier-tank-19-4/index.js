// The Cartier Tank 19.4 mm wide in the versions Cartier sells (models.js), by default the Tank Américaine small in steel, ref. WSTA0117: what the stage needs to
// know about it. How it is built is shared by the Tank's widths (site/watch3d/families/tank/); its measures are in dims.js.
import { tank } from '../../families/tank/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cartier-tank-19-4',
  label: '3D model of a long, curved rectangular watch in steel or gold with Roman numerals, two blue hands and a faceted blue stone in its eight-sided crown, on a shiny alligator strap. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Cartier Tank Américaine, ref. WSTA0117.',
  // moved so that the whole watch, in its largest version, is in the picture
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 165, target: [-2.2, 0.9, -19.4] },
    back: { dir: [0.6, 0.1, -0.79], dist: 170, target: [-1.7, 0.1, -21.3] },
  },
  flat: { outline: size.outline(models[0]) },     // the flat dial shows the whole case and is not cut to a circle
  options: { axes, models },
};

export const build = tank(size, models);
