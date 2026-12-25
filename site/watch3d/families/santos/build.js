// The Santos de Cartier in every version Cartier sells of one size: which parts it is made of. The part files are shared by the sizes,
// and what differs between two sizes stands in each watch's own folder: its measures (dims.js) and its versions (models.js). How the
// parts are put together and changed is the kit's (kit/versions.js). Nothing is pressed or turned by the reader: the bezel is screwed
// down. What moves: the hands, and the date disc of the large.
//
// Who builds what (the seams). Every size comes from dims.js by way of size.js, and from band.js for the bracelet:
//   case.js      the body from its underside to the brushed top, lugs, polished bevel and lower edge, the crown guards and the notch;
//                everything under the bezel out of sight down to the dial (buildCase). The crown with its stone (buildCrown).
//   bezel.js     the bent, screwed bezel from bezelLow(y) up, its eight screws, the brushed ring between it and the dial (buildBezel);
//                the bent crystal, meshes named 'crystal...' (buildCrystal).
//   dial.js      dial, print, applied numerals, the date window with its disc. Sets the date from the time it is given.
//                faces.js: what each dial looks like. lettering.js: the outlines of the print and of the engraved name.
//   hands.js     three hands and their cap; one child per hand under a group named 'hands'.
//   back.js      the closed back: plate, raised panel, eight screws, engraving, and the two bars that let go of the band.
//   bracelet.js  both halves from the lugs to the last pins: links, tongues, screws, the buttons of the last five links a side.
//   clasp.js     the closed folding clasp between the last pins: cover, plaque with the double C, plate, blades, button.
//   strap.js     the leather or rubber strap and its two plates at the lugs, along strapline.js. buckle.js: its folding buckle.
//   finish.js    the metals: metals.of(id), by the ids of models.js. rooms.js: the light room the polished metal mirrors.
import { inVersions } from '../../kit/versions.js';
import { makeMetals } from './finish.js';
import { makeRooms } from './rooms.js';
import { faceOf } from './faces.js';

const FIXED = [['crystal', () => import('./bezel.js'), 'buildCrystal']];
const BRACELET = [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']];
const STRAP = [['strap', () => import('./strap.js'), 'buildStrap'], ['buckle', () => import('./buckle.js'), 'buildBuckle']];
const UNITS = {
  body: { key: (m) => m.metal, parts: () => [
    ['case', () => import('./case.js'), 'buildCase'], ['crown', () => import('./case.js'), 'buildCrown'],
    ['bezel', () => import('./bezel.js'), 'buildBezel'], ['back', () => import('./back.js'), 'buildBack'],
  ] },
  face: { key: (m) => m.dial, parts: () => [['dial', () => import('./dial.js'), 'buildDial']] },
  // a group of their own: watch3d/flat.js takes the hands' pictures by hiding every group of the watch but theirs
  hands: { key: (m) => faceOf(m.dial).hands, parts: () => [['hands', () => import('./hands.js'), 'buildHands']] },
  band: { key: (m) => (m.band === 'strap' ? `${m.leather} ${m.metal}` : `${m.band} ${m.metal}`), parts: (m) => (m.band === 'bracelet' ? BRACELET : STRAP) },
};

/** The stage's own views that would cut off the bracelet, set a little farther off or aside. Both sizes share them, so a change of size shows true to scale. */
export const views = {
  hero: { dir: [0.38, 0.41, 0.83], dist: 172, target: [-1.4, 5.8, -11.2] },
  side: { dir: [1, 0.06, 0.03], dist: 188, target: [0, 0, -23.2] },
  back: { dir: [0.6, 0.1, -0.79], dist: 200, target: [-6.3, -1.3, -13] },
  clasp: { dir: [0.12, -0.16, -1], dist: 178, target: [3.5, -1.2, -29.4] },
};

/** The flat picture shows the whole square head, lugs and crown and all, and is not cut to a circle. */
export const flat = ({ D }) => { const r = D.out.at(-1)[1] + 0.1; return { outline: [[-r, -r], [r, -r], [r, r], [-r, r]] }; };

/** The build() of a watch: size as sizeOf() makes it (its dims.js), models the versions it is sold in (its models.js). */
export const santos = (size, models) => inVersions({
  size, models, fixed: FIXED, units: UNITS,
  dress({ M, renderer }) {
    const rooms = makeRooms(renderer), metals = makeMetals(M, rooms);
    return { rooms, metals, keep: [rooms, ...metals.all], dispose() { metals.dispose(); rooms.dispose(); } };
  },
});
