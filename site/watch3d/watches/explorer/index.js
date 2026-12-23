// The Rolex Explorer 36 in both metals Rolex sells it in (models.js), by default in Oystersteel, ref. 124270: what the stage needs to
// know about it. How it is built is shared by the Explorer's sizes (site/watch3d/families/explorer/); its measurements are in dims.js.
import { explorer } from '../../families/explorer/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'explorer',
  label: '3D model of a watch in steel, or in steel and gold, with a black dial, large 3, 6 and 9 numerals and a three-row metal bracelet. The line under it says which version it shows. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Rolex Explorer, ref. 124270.',
  options: { axes, models },
};

export const build = explorer(size, models);
