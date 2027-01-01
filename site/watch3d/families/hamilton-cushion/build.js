// Hamilton's American Classic Cushion Mechanical in every version of one size: which parts it is made of. The part files are shared by the
// two sizes; what differs between them stands in each watch's own folder: its measures (dims.js) and its versions (models.js). How parts
// are put together and changed is the kit's (kit/versions.js). Nothing on the watch is pressed. What moves: the hands and the movement.
//
// Who builds what. Every measure comes from size.D; a closed line of the cushion from size.cushion(D.<line>).
//   case.js       middle case with its lugs, bezel, ring, dark inner wall (buildCase); engraving.js: the cut pattern of the engraved version
//   crown.js      the fluted crown with the winged star (buildCrown)
//   crystal.js    the low domed crystal (buildCrystal), meshes named 'crystal...'
//   back.js       everything under z 0 but the movement: plate, screws, text, window ring and back glass (buildBack)
//   dial.js       plate, print, numerals, sunk small seconds (buildDial); faces.js: what each dial looks like; numerals-*.js, lettering.js: outlines
//   hands.js      hour, minute and small seconds hand with their pins, one child per hand (buildHands)
//   strap.js      the leather (buildStrap); leather.js: its grain and colors; band.js: where it runs, in numbers
//   buckle.js     the pin buckle (buildBuckle)
//   movement.js   the H-42, one named mesh or group for each real part (buildMovement); group name 'movement', so it loads after the first picture
//   finish.js, rooms.js   the metals, and the light rooms the polished ones mirror
import { inVersions } from '../../kit/versions.js';
import { makeTrims } from './finish.js';

const FIXED = [
  ['crystal', () => import('./crystal.js'), 'buildCrystal'],
  ['movement', () => import('./movement.js'), 'buildMovement'],
];
const UNITS = {
  shell: { key: (m) => m.case, parts: () => [['case', () => import('./case.js'), 'buildCase'], ['crown', () => import('./crown.js'), 'buildCrown']] },
  back: { key: (m) => m.ref, parts: () => [['back', () => import('./back.js'), 'buildBack']] },
  face: { key: (m) => m.dial, parts: () => [['dial', () => import('./dial.js'), 'buildDial']] },
  hands: { key: (m) => m.dial, parts: () => [['hands', () => import('./hands.js'), 'buildHands']] },
  band: { key: (m) => `${m.strap} ${m.case === 'pvd'}`, parts: () => [['strap', () => import('./strap.js'), 'buildStrap'], ['buckle', () => import('./buckle.js'), 'buildBuckle']] },
};

/** The flat picture is cut to the cushion, not to a circle. */
export const flat = (size) => ({ outline: size.outline() });

export const views = {
  hero: { dir: [0.38, 0.41, 0.83], dist: 200, target: [0, 6, -14] },
  back: { dir: [0.497, 0.105, -0.861], dist: 200, target: [0, 0, -22] },
  side: { dir: [1, 0.06, 0.03], dist: 188, target: [0, 0, -25] },
  bracelet: { dir: [0.5, -0.9, 0.33], dist: 170, target: [2.6, -6, -23] },
  clasp: { dir: [0.12, -0.16, -1], dist: 182, target: [0, 0, -30] },
};

/** The build() of a watch: size as sizeOf() makes it (its dims.js), models the versions it is sold in (its models.js). */
export const cushion = (size, models) => inVersions({
  size, models, fixed: FIXED, units: UNITS,
  dress({ M, renderer }) {
    const trims = makeTrims(M, renderer);
    return { trims, trim: (m) => trims[m.case === 'pvd' ? 'pvd' : 'steel'], keep: [trims.rooms, ...Object.values(trims.steel), ...Object.values(trims.pvd)], dispose: trims.dispose };
  },
});
