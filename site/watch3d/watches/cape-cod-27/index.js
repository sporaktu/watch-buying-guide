// The Hermès Cape Cod Mini, 27 mm, in the versions Hermès lists (models.js), by default in steel on the natural Barenia single tour strap,
// ref. W408339WW00: what the stage needs to know about it. How it is built is shared by the Cape Cod's sizes
// (site/watch3d/families/cape-cod/); its measurements are in dims.js.
import { capeCod, outline } from '../../families/cape-cod/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cape-cod-27',
  label: '3D model of a very small steel or yellow gold watch: a square sunburst dial in a rectangular case between two rounded rails, on a leather strap that goes once or twice round the wrist. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Hermès Cape Cod 27 mm, ref. W408339WW00.',
  // further back and to one side of the stage's own places, so that the whole double strap is in every picture
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 155, target: [-3, 4, -9.5] },
    back: { dir: [0.6, 0.1, -0.79], dist: 165, target: [-9, -1, -15] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 160, target: [-4, -8, -18] },
  },
  flat: { outline: outline(size) },      // the flat picture is cut to the case, not to a circle
  options: { axes, models },
};

export const build = capeCod(size, models);
