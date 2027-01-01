// The Cartier Tank 16.5 mm wide in the versions Cartier sells (models.js), by default the Tank Louis Cartier mini in yellow gold, ref. WGTA0352: what the stage needs to
// know about it. How it is built is shared by the Tank's widths (site/watch3d/families/tank/); its measures are in dims.js.
import { tank } from '../../families/tank/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cartier-tank-16-5',
  crystal: 'mineral',
  label: '3D model of a very small rectangular yellow gold watch with Roman numerals, blue hands and a blue stone in its crown, on a black leather strap. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Cartier Tank Louis Cartier, ref. WGTA0352.',
  // moved so that the whole watch, in its largest version, is in the picture
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 163, target: [-0.5, 2.8, -21.1] },
    side: { dir: [1, 0.06, 0.03], dist: 170, target: [0.2, 0.2, -27.7] },
    back: { dir: [0.6, 0.1, -0.79], dist: 176, target: [-5.2, -0.5, -24] },
  },
  flat: { outline: size.outline(models[0]) },     // the flat dial shows the whole case and is not cut to a circle
  options: { axes, models },
};

export const build = tank(size, models);
