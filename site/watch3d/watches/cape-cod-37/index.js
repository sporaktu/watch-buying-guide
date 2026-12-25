// The Hermès Cape Cod Large, 37 mm, in the versions Hermès lists (models.js), by default in steel on the étoupe single tour strap,
// ref. W043640WW00: what the stage needs to know about it. How it is built is shared by the Cape Cod's sizes
// (site/watch3d/families/cape-cod/); its measurements are in dims.js.
import { capeCod } from '../../families/cape-cod/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cape-cod-37',
  label: '3D model of a steel watch: a square dial with a round minute track and a date in a rectangular case between two rounded rails, on a leather strap that goes once or twice round the wrist. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Hermès Cape Cod 37 mm, ref. W043640WW00.',
  options: { axes, models },
};

export const build = capeCod(size, models);
