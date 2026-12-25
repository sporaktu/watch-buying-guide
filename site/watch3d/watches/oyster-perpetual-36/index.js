// The Rolex Oyster Perpetual 36 in every version Rolex sells (models.js), by default ref. 126000-0014 with the black dial: what the
// stage needs to know about it. The parts are the family's (site/watch3d/families/oyster-perpetual/), made at this size's
// measurements (dims.js).
import { size } from './dims.js';
import { axes, models } from './models.js';
import { oysterPerpetual } from '../../families/oyster-perpetual/build.js';

export const about = {
  id: 'oyster-perpetual-36',
  label: '3D model of a simple watch in steel, or in steel with a yellow gold bezel and crown, with baton markers and a three-link steel bracelet. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Rolex Oyster Perpetual 36, ref. 126000.',
  options: { axes, models },
};

export const build = oysterPerpetual(size, models);
