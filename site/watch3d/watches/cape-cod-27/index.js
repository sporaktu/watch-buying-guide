// The Hermès Cape Cod Mini, 27 mm, in the versions Hermès lists (models.js), by default in steel on the natural Barenia single tour strap,
// ref. W408339WW00: what the stage needs to know about it. How it is built is shared by the Cape Cod's sizes
// (site/watch3d/families/cape-cod/); its measurements are in dims.js.
import { capeCod } from '../../families/cape-cod/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cape-cod-27',
  label: '3D model of a very small steel or yellow gold watch: a square sunburst dial in a rectangular case between two rounded rails, on a leather strap that goes once or twice round the wrist. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Hermès Cape Cod 27 mm, ref. W408339WW00.',
  options: { axes, models },
};

export const build = capeCod(size, models);
