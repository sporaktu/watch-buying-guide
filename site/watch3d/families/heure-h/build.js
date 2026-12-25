// The Hermès Heure H in every version of one size: which parts it is made of. The part files are shared by the sizes; what differs between
// two sizes stands in each watch's own folder: its measures (dims.js) and its versions (models.js). How the parts are put together and
// changed is the kit's (kit/versions.js). Nothing on the watch is pressed or turned by the reader. What moves: the hands.
//
// Built once: back, crystal. Built again when a version needs another one: the shell (case, crown), the face, the hands, the band.
//
//   size.js, band.js   the measures and the letter H's outline; where the strap runs
//   shape.js           walls and faces from an outline
//   case.js            the H, the rim of the glass and the ledge inside it; the crown; the crystal
//   back.js            the plate under the wrist side
//   dial.js            plate, print, raised line and numerals; numerals.js: the numerals; lettering.js: the slab capitals
//   hands.js           the hands and their pin, one child per hand
//   strap.js           the leather; leathers.js: its colors and grain
//   buckle.js          the pin buckle
//   bracelet.js        the steel bracelet and its clasp, on the Mini and the Small
//   finish.js, rooms.js   the metals, and the light room the polished ones mirror
import { inVersions } from '../../kit/versions.js';
import { makeTrims } from './finish.js';
import { makeRooms } from './rooms.js';

const FIXED = [
  ['back', () => import('./back.js'), 'buildBack'],
  ['crystal', () => import('./case.js'), 'buildCrystal'],
];
const onLinks = (m) => m.strap === 'bracelet';
const UNITS = {
  shell: { key: (m) => m.metal, parts: () => [['case', () => import('./case.js'), 'buildCase'], ['crown', () => import('./case.js'), 'buildCrown']] },
  face: { key: (m) => m.metal, parts: () => [['dial', () => import('./dial.js'), 'buildDial']] },
  // a group of their own: watch3d/flat.js takes the hands' pictures by hiding every group of the watch but theirs
  hands: { key: (m) => `${m.metal} ${onLinks(m)}`, parts: () => [['hands', () => import('./hands.js'), 'buildHands']] },
  band: { key: (m) => `${m.strap} ${m.metal}`, parts: (m) => (onLinks(m)
    ? [['strap', () => import('./bracelet.js'), 'buildBracelet'], ['buckle', () => import('./bracelet.js'), 'buildClasp']]
    : [['strap', () => import('./strap.js'), 'buildStrap'], ['buckle', () => import('./buckle.js'), 'buildBuckle']]) },
};

/** The views that differ from the stage's own: the strap's loop is taller than a bracelet's, and the whole watch has to be in each. */
/** The flat picture is cut to the letter H, not to a circle, which would take the corners off the dial. */
export const flat = (size) => ({ outline: size.outline().map(([x, y]) => [x, y]) });

export const views = {
  hero: { dir: [0.38, 0.41, 0.83], dist: 200, target: [0, 7, -15] },
  back: { dir: [0.497, 0.105, -0.861], dist: 200, target: [0, 0, -22] },
  clasp: { dir: [0.12, -0.16, -1], dist: 182, target: [0, 0, -30] },
};

/** The build() of a watch: size as sizeOf() makes it (its dims.js), models the versions it is sold in (its models.js). */
export const heureH = (size, models) => inVersions({
  size, models, fixed: FIXED, units: UNITS,
  dress({ M, renderer }) {
    const rooms = makeRooms(renderer, size.D.footY / 14.6), trims = makeTrims(M, rooms, size.own('finish', 'METALS', {}));
    // on the bracelet the pin in the middle of the hands is steel, also where the leather versions have a brass one [R]
    const links = { ...trims.steel, pin: trims.steel.hub };
    return {
      rooms, trims, trim: (m) => (onLinks(m) ? links : trims[m.metal]),
      keep: [rooms, ...Object.values(trims)], dispose() { for (const t of Object.values(trims)) for (const m of Object.values(t)) m.dispose(); rooms.dispose(); },
    };
  },
});
