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
  options: { axes, models },
};

export const build = tank(size, models);
