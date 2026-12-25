// The Santos de Cartier medium in every version Cartier sells (models.js), by default in steel with the silvered opaline dial, ref. WSSA0029:
// what the stage needs to know about it. How it is built is shared by the sizes (site/watch3d/families/santos/); its measurements are
// in dims.js.
import { santos, views, flat } from '../../families/santos/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cartier-santos-medium',
  label: '3D model of a square watch with rounded corners, a bezel held by eight screws, Roman numerals and a crown set with a stone. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Santos de Cartier medium, 35.1 mm, ref. WSSA0029.',
  options: { axes, models },
  views,
  flat: flat(size),
};

export const build = santos(size, models);
