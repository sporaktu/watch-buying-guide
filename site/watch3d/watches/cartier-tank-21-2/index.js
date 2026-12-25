// The Cartier Tank 21.2 mm wide in the versions Cartier sells (models.js), by default the Tank Française small in steel, ref. WSTA0129: what the stage needs to
// know about it. How it is built is shared by the Tank's widths (site/watch3d/families/tank/); its measures are in dims.js.
import { tank } from '../../families/tank/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cartier-tank-21-2',
  label: '3D model of a small rectangular watch in steel or yellow gold with raised Roman numerals, two blue hands and a blue stone in its seven-sided crown, on a bracelet. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Cartier Tank Française, ref. WSTA0129.',
  flat: { outline: size.outline(models[0]) },     // the flat dial shows the whole case and is not cut to a circle
  options: { axes, models },
};

export const build = tank(size, models);
