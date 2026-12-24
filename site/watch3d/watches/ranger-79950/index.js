// The Tudor Ranger 39 (ref. 79950) in every version Tudor sells, by default with the "Dune white" dial on the steel bracelet
// (M79950-0008): what the stage needs to know about it.
//
// The parts and the build are the family's (../../families/ranger/build.js, which holds the part contract); the measurements
// are this watch's (dims.js) and so are the versions it is sold in (models.js).
import { ranger } from '../../families/ranger/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'ranger-79950',
  label: '3D model of a satin steel field watch with large 3, 6, 9 and 12 numerals and arrow-shaped hands, on a three-link steel bracelet or a green fabric strap. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Tudor Ranger 39 mm, ref. 79950.',
  options: { axes, models },
};

export const build = ranger(size, models);
