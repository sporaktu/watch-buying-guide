// The Santos-Dumont large in every version Cartier sells (models.js), by default in steel with the silver sunray dial, ref. WSSA0085. A watch
// of its own beside the Santos de Cartier: a thinner case with plain sides, a crown with a ring of beads and a smooth stone, two hands, no
// date, a leather strap. How the versions are put together and changed is the kit's (kit/versions.js). Nothing is pressed or turned.
//
//   dims.js      the measurements and the curves and surfaces every part is cut to; lettering.js: outlines of the print and the engravings
//   case.js      the body from its underside to the brushed top, lugs, narrow bevel and lower edge (buildCase); crown.js: the crown (buildCrown)
//   bezel.js     the sloped, bent, screwed bezel and the ring between it and the dial (buildBezel); the crystal, meshes 'crystal...' (buildCrystal)
//   dial.js      dial, print, raised numerals; faces.js: what each dial looks like.  hands.js: two hands, one child each under a group 'hands'
//   back.js      the closed back: plate, square panel, four screws, engraving by movement and metal
//   strap.js     the alligator strap along strapline.js (buildStrap); buckle.js: its pin buckle (buildBuckle).  finish.js: the metals
import { inVersions } from '../../kit/versions.js';
import { makeRooms } from '../../families/santos/rooms.js';
import { flat } from '../../families/santos/build.js';
import { makeMetals } from './finish.js';
import { faceOf } from './faces.js';
import { size } from './dims.js';
import { axes, models } from './models.js';

export const about = {
  id: 'cartier-santos-dumont',
  label: '3D model of a thin square watch with rounded corners, a bezel held by eight screws, Roman numerals, two hands and a beaded crown with a blue stone, on a leather strap. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Santos-Dumont large, 31.4 mm, ref. WSSA0085.',
  options: { axes, models },
  views: {       // the stage's own cut off the strap
    hero: { dir: [0.38, 0.41, 0.83], dist: 165, target: [-0.7, 6, -11.6] },
    back: { dir: [0.6, 0.1, -0.79], dist: 186, target: [-5.8, -1.4, -12.6] },
  },
  flat: flat(size),
};

const FIXED = [['crystal', () => import('./bezel.js'), 'buildCrystal']];
const UNITS = {
  body: { key: (m) => m.metal, parts: () => [
    ['case', () => import('./case.js'), 'buildCase'], ['crown', () => import('./crown.js'), 'buildCrown'], ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ] },
  back: { key: (m) => `${m.metal} ${m.movement}`, parts: () => [['back', () => import('./back.js'), 'buildBack']] },
  face: { key: (m) => m.dial, parts: () => [['dial', () => import('./dial.js'), 'buildDial']] },
  // a group of their own: watch3d/flat.js takes the hands' pictures by hiding every group of the watch but theirs
  hands: { key: (m) => faceOf(m.dial).hands, parts: () => [['hands', () => import('./hands.js'), 'buildHands']] },
  band: { key: (m) => `${m.strap} ${m.metal}`, parts: () => [['strap', () => import('./strap.js'), 'buildStrap'], ['buckle', () => import('./buckle.js'), 'buildBuckle']] },
};

export const build = inVersions({
  size, models, fixed: FIXED, units: UNITS,
  dress({ M, renderer }) {
    const rooms = makeRooms(renderer), metals = makeMetals(M, rooms);
    return { rooms, metals, keep: [rooms, ...metals.all], dispose() { metals.dispose(); rooms.dispose(); } };
  },
});
