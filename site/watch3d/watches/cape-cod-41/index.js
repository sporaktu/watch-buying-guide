// The Hermès Cape Cod 41 mm, in the versions Hermès lists (models.js), by default in steel with the quartz movement on the natural Barenia single tour strap,
// ref. W044344WW00: what the stage needs to know about it. How it is built is shared by the Cape Cod's sizes
// (site/watch3d/families/cape-cod/); its measurements are in dims.js.
import { capeCod, outline } from '../../families/cape-cod/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cape-cod-41',
  label: '3D model of a large steel or titanium watch: a square dial with a square minute track and a date in a rectangular case between two rounded rails, on a leather or rubber strap. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Hermès Cape Cod 41 mm, ref. W044344WW00.',
  // further back and to one side of the stage's own places, so that the whole strap is in every picture
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 182, target: [-0.5, 4, -10.5] },
    back: { dir: [0.6, 0.1, -0.79], dist: 188, target: [-7, -1, -13.5] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 172, target: [2, -4, -17] },
  },
  flat: { outline: outline(size) },      // the flat picture is cut to the case, not to a circle
  options: { axes, models },
};

export const build = capeCod(size, models);
