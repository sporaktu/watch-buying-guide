// The Rolex Oyster Perpetual 41 in every version Rolex sells (models.js), by default the green one of its first reference, 124300:
// what the stage needs to know about it. The parts are the family's (site/watch3d/families/oyster-perpetual/), made at the
// measurements of the version's own case: dims.js for the first, dims-134300.js for all that Rolex has sold since 2025.
import { size as first } from './dims.js';
import { size as current } from './dims-134300.js';
import { axes, models } from './models.js';
import { oysterPerpetual } from '../../families/oyster-perpetual/build.js';

export const about = {
  id: 'oyster-perpetual-41-opus56',
  label: '3D model of a simple watch in steel, or in steel with a yellow gold bezel and crown, with baton markers and a three-link steel bracelet. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Rolex Oyster Perpetual 41, ref. 124300.',
  options: { axes, models },
};

export const build = oysterPerpetual((model) => (model.body === '124300' ? first : current), models);
