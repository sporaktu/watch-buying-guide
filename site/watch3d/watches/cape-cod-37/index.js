// The Hermès Cape Cod Large, 37 mm, in the versions Hermès lists (models.js), by default in steel on the étoupe single tour strap,
// ref. W043640WW00: what the stage needs to know about it. How it is built is shared by the Cape Cod's sizes
// (site/watch3d/families/cape-cod/); its measurements are in dims.js.
import { capeCod, outline } from '../../families/cape-cod/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cape-cod-37',
  label: '3D model of a steel watch: a square dial with a round minute track and a date in a rectangular case between two rounded rails, on a leather strap that goes once or twice round the wrist. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Hermès Cape Cod 37 mm, ref. W043640WW00.',
  // further back and to one side of the stage's own places, so that the whole double strap is in every picture
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 174, target: [-5, 5, -9] },
    back: { dir: [0.6, 0.1, -0.79], dist: 188, target: [-12, -2, -17.5] },
    clasp: { dir: [0.12, -0.16, -1], dist: 182, target: [-6, -1.5, -30.5] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 192, target: [-5, -9.5, -20.5] },
  },
  flat: { outline: outline(size) },      // the flat picture is cut to the case, not to a circle
  options: { axes, models },
};

export const build = capeCod(size, models);
