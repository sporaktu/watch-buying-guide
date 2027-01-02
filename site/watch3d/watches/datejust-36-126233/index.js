// The Rolex Datejust 36 in every version Rolex sells (models.js), by default ref. 126233-0017 in steel and yellow gold: what the
// stage needs to know about it. How it is built is shared by the Datejust's sizes (site/watch3d/families/datejust/); its
// measurements are in dims.js.
import { datejust } from '../../families/datejust/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'datejust-36-126233',
  label: '3D model of a watch in steel, or in steel and gold, with a magnified date at 3 and a metal bracelet. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate. Scroll or pinch to zoom in.',
  caption: 'After the Rolex Datejust 36, ref. 126233.',
  options: { axes, models },
};

export const build = datejust(size, models, { apart: true });
