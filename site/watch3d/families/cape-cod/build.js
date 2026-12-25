// The Cape Cod in every version of one size: which parts it is made of. The part files are shared by the sizes, and what differs
// between two sizes stands in each watch's own folder: its measures (dims.js) and its versions (models.js). How the parts are put
// together and changed is the kit's (kit/versions.js). Nothing on the watch is pressed or turned by the reader. What moves: the hands.
//
// Built once: case, crown, back, crystal. Built again when a version needs another one: the face, the hands, the band.
//
// Who builds what (the seams). Every size comes from dims.js by way of size.js, and from band.js for the strap:
//   case.js      the two rails from tip to tip with the lugs, the body between them, its face up to the crystal's groove, the flank
//                down to z D.flankZ, the two stubs, the bars between the lugs, a floor under the dial (buildCase); the crown and its
//                tube (buildCrown). Not the back plate.
//   back.js      the brushed plate from z 0 to D.plateThick with its four screws and the sunk medallion.
//   dial.js      the dial at z D.dialZ, its numerals and print, and the wall from it up to the crystal (buildDial).
//   numerals.js  the shapes of the numerals and the letters, as outlines.
//   crystal.js   the sapphire between size.glassUnder and size.glassTop with the grey line round it; meshes named 'crystal...', the
//                line named 'gasket'.
//   hands.js     the hands, hubs and the pin; one child per hand under a group named 'hands'.
//   strap.js     both pieces of leather: from the bars at 12 and 6 to the pin of the buckle and to the point, once or twice round.
//   buckle.js    the buckle, its tongue and pin, and the two keepers.
//   finish.js    the metals; rooms.js: the light room the polished steel mirrors; leathers.js, faces.js: colours.
import { inVersions } from '../../kit/versions.js';
import { makeMetals } from './finish.js';
import { makeRooms } from './rooms.js';
import { faceOf } from './faces.js';
import { leatherOf } from './leathers.js';

export const FIXED = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['crown', () => import('./case.js'), 'buildCrown'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['crystal', () => import('./crystal.js'), 'buildCrystal'],
];
export const UNITS = {
  face: { key: (m) => m.dial || 'silver', parts: () => [['dial', () => import('./dial.js'), 'buildDial']] },
  // a group of their own: watch3d/flat.js takes the hands' pictures by hiding every group of the watch but theirs
  hands: { key: (m) => m.dial || 'silver', parts: () => [['hands', () => import('./hands.js'), 'buildHands']] },
  band: { key: (m) => `${m.tour} ${m.leather || m.strap} ${m.clasp || ''}`, parts: () => [
    ['strap', () => import('./strap.js'), 'buildStrap'],
    ['buckle', () => import('./buckle.js'), 'buildBuckle'],
  ] },
};

/** The build() of a watch: size as sizeOf() makes it (its dims.js), models the versions it is sold in (its models.js). */
export const capeCod = (size, models) => inVersions({
  size, models, fixed: FIXED, units: UNITS,
  dress({ M, renderer }) {
    const rooms = makeRooms(renderer), metals = makeMetals(M, rooms, models);
    // metals: finish.js; face(model): its dial; leather(model): the strap's colours; path(model): the strap's way round the wrist
    return {
      metals, rooms, face: (m) => faceOf(m.dial), leather: leatherOf, path: (m) => size.band(m.tour),
      keep: [rooms, ...Object.values(metals.sets)], dispose() { metals.dispose(); rooms.dispose(); },
    };
  },
});
