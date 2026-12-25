// The Hermès Heure H Large in the versions Hermès sells (models.js), by default ref. W404257WW00: what the stage needs to know about it.
// How it is built is shared by the sizes (site/watch3d/families/heure-h/); its measurements are in dims.js.
import { flat, heureH, views } from '../../families/heure-h/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'hermes-heure-h-34',
  label: '3D model of a Hermès Heure H Large: a flat polished case in the shape of the letter H, a square white dial with raised numerals, a seconds hand and a leather strap with a pin buckle. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Hermès Heure H Large, ref. W404257WW00.',
  views,
  flat: flat(size),
  options: { axes, models },
};

export const build = heureH(size, models);
