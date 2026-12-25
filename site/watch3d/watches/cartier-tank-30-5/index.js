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
  options: { axes, models },
};

export const build = tank(size, models);
