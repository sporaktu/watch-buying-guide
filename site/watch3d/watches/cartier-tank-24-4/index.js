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
  options: { axes, models },
};

export const build = tank(size, models);
