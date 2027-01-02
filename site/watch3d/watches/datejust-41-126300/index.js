// The Rolex Datejust 41 in every version Rolex sells (models.js), by default in Oystersteel with the white dial, ref. 126300-0005:
// what the stage needs to know about it. How it is built is shared by the Datejust's sizes (site/watch3d/families/datejust/);
// its measurements are in dims.js.
import { datejust } from '../../families/datejust/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'datejust-41-126300',
  label: '3D model of a watch in steel, or in steel and gold, with a magnified date at 3 and a metal bracelet. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate. Scroll or pinch to zoom in.',
  caption: 'After the Rolex Datejust 41, ref. 126300.',
  options: { axes, models },
};

export const build = datejust(size, models, { apart: true });
