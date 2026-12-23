// The Tudor Ranger 36 (ref. 79930) in every version Tudor sells, by default with the black dial on the steel bracelet
// (M79930-0001): what the stage needs to know about it.
//
// The parts and the build are shared with the Ranger 39 (../../families/ranger/build.js, which holds the part contract); the
// measurements are this watch's (dims.js) and so are the versions it is sold in (models.js).
import { ranger } from '../../families/ranger/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'ranger-36-79930',
  label: '3D model of a satin steel field watch with 3, 6, 9 and 12 in large numerals and arrow-shaped hands, on a three-row steel bracelet or a green fabric strap. The line under it says which version it shows. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Tudor Ranger 36 mm, ref. 79930.',
  options: { axes, models },
};

export const build = ranger(size, models);
