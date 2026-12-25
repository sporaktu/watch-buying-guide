// The Cartier Tank 27.75 mm wide in the versions Cartier sells (models.js), by default the Tank Louis Cartier large in rose gold, ref. WGTA0346: what the stage needs to
// know about it. How it is built is shared by the Tank's widths (site/watch3d/families/tank/); its measures are in dims.js.
import { tank } from '../../families/tank/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cartier-tank-27-75',
  label: '3D model of a rectangular watch in gold or platinum with Roman numerals on a dial of fine rays, blue hands and a stone in its crown, on an alligator strap. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Cartier Tank Louis Cartier, ref. WGTA0346.',
  options: { axes, models },
};

export const build = tank(size, models);
