// The Hermès Cape Cod 41 mm, in the versions Hermès lists (models.js), by default in steel with the quartz movement on the natural Barenia single tour strap,
// ref. W044344WW00: what the stage needs to know about it. How it is built is shared by the Cape Cod's sizes
// (site/watch3d/families/cape-cod/); its measurements are in dims.js.
import { capeCod } from '../../families/cape-cod/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cape-cod-41',
  label: '3D model of a large steel or titanium watch: a square dial with a square minute track and a date in a rectangular case between two rounded rails, on a leather or rubber strap. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Hermès Cape Cod 41 mm, ref. W044344WW00.',
  options: { axes, models },
};

export const build = capeCod(size, models);
