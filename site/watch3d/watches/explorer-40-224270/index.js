// The Rolex Explorer 40 in Oystersteel, ref. 224270, the only version Rolex sells of this size: what the stage needs to know about it.
// How it is built is shared by the Explorer's sizes (site/watch3d/families/explorer/); its measurements are in dims.js.
import { explorer } from '../../families/explorer/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'explorer-40-224270',
  label: '3D model of a steel watch with a black dial, large 3, 6 and 9 numerals and a three-row steel bracelet. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Rolex Explorer 40, ref. 224270.',
  options: { axes, models },
};

export const build = explorer(size, models);
