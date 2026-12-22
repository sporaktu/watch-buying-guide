// The Oyster Perpetual 41 in every version Rolex sells, and the green one of its first reference: what the stage needs to know
// about it. The parts are the family's (site/watch3d/families/oyster-perpetual/), made at this size's measurements (dims.js).
import { size } from './dims.js';
import { axes, models } from './models.js';
import { oysterPerpetual } from '../../families/oyster-perpetual/build.js';

export const about = {
  id: 'oyster-perpetual-41-opus56',
  label: '3D model of a plain steel watch with a gloss green dial, white baton markers and a three-row steel bracelet. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Rolex Oyster Perpetual 41, ref. 124300.',
};

export const build = oysterPerpetual(size, models);
