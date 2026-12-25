// The Omega Constellation 29 mm in the versions sold without diamonds on the bezel (models.js), by default ref. 131.20.29.20.02.002 (steel and yellow gold, frosted silver dial):
// what the stage needs to know about it. How it is built is shared by the small sizes (site/watch3d/families/constellation/, whose
// build.js says which file builds what); its measurements are in dims.js.
import { constellation } from '../../families/constellation/build.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'constellation-29',
  label: '3D model of a small automatic watch in steel, or in steel and gold, with claws at 3 and 9, Roman numerals on the bezel, a star and a date on the dial, an integrated bracelet and its movement behind glass. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Omega Constellation 29 mm, ref. 131.20.29.20.02.002.',
  light: { rim: { strength: 0.35 } },      // the kit's bluish side lamp blew out the claws at 3 and the bezel beside them, which are grey to black in the maker's pictures
  // a small watch on a round, shallow loop: the camera stands nearer than the stage's own, and the clasp hangs higher
  views: {
    hero: { dir: [0.38, 0.41, 0.83], dist: 156, target: [0, 0, -10] },
    front: { dir: [0, 0, 1], dist: 132, target: [0, 0, 0] },
    side: { dir: [1, 0.06, 0.03], dist: 162, target: [0, 0, -16] },
    back: { dir: [0.6, 0.1, -0.79], dist: 140, target: [0, 0, -10] },     // past the clasp, which is as wide as half the back
    clasp: { dir: [0.12, -0.16, -1], dist: 146, target: [0, 0, -36] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 160, target: [0, -4, -17] },
  },
  options: { axes, models },
};

export const build = constellation(size, models, { movement: true });
