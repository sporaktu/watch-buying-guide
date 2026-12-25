// The Rolex Lady-Datejust 28 in every version Rolex sells without set stones (models.js), by default ref. 279174-0001 in steel and
// white gold: what the stage needs to know about it. How it is built is shared by the Datejust's sizes
// (site/watch3d/families/datejust/); its measurements are in dims.js.
import { datejust } from '../../families/datejust/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'lady-datejust-28-279174',
  label: '3D model of a small watch in steel, in steel and gold, or in gold, with a magnified date at 3 and a metal bracelet. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate. Scroll or pinch to zoom in.',
  caption: 'After the Rolex Lady-Datejust 28, ref. 279174.',
  options: { axes, models },
};

export const build = datejust(size, models);
