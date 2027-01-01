// Hamilton's American Classic Cushion Mechanical, 30 mm, in the versions Hamilton sells (models.js), by default ref. H36109720: what the stage
// needs to know about it. How it is built is shared by the two sizes (site/watch3d/families/hamilton-cushion/); its measures are in dims.js.
import { cushion, flat, views } from '../../families/hamilton-cushion/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'hamilton-cushion-30',
  label: '3D model of a Hamilton American Classic Cushion Mechanical, 30 mm: a polished case in the shape of a cushion, a beige dial with square numerals, small seconds at 6, a leather strap with a pin buckle, and a hand-wound movement behind a glass back. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Hamilton American Classic Cushion Mechanical 30 mm, ref. H36109720.',
  views,
  flat: flat(size),
  options: { axes, models },
};

export const build = cushion(size, models);
