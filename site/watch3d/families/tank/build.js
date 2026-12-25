// The Cartier Tank in every version sold of one width: which parts it is made of. The part files are shared by the widths; what differs
// between two widths stands in each watch's own folder: its measures (dims.js) and its versions (models.js). How the parts are put
// together and changed is the kit's (kit/versions.js). A version names its line (must, louis ...): each line has its own measures.
//
// Who builds what (the seams). Every measure comes from size.of(model), the bands' paths from size.bracelet(model) and size.strap(model):
//   case.js      the two brancards with their screws, the body between them, the brushed bars, the frame round the crystal down to the
//                dial's edge, and the dark inside (buildCase); the crystal (buildCrystal, meshes named 'crystal...').
//   crown.js     collar, beaded ring, cone and stone.
//   back.js      everything below z 0 inside the back plate's outline: plate, screws, engraving.
//   dial.js      the dial's plate and print. faces.js: what each dial looks like. numerals.js: the Roman numerals as outlines.
//   hands.js     hour and minute hand, hubs and pin.
//   bracelet.js  end pieces, H links and centre plates, screws; clasp.js: the folding clasp under the middle links, clasp-push.js: the extra-large one's, with two push pieces.
//   strap.js     the leather, its lining, stitches, holes and loops; buckle.js: the pin buckle on it.
//   finish.js    the metals: F is the set of the version's metal.
import { inVersions } from '../../kit/versions.js';
import { makeFinishes } from './finish.js';
import { faceOf } from './faces.js';

const steelBand = (m) => m.band === 'bracelet';
const UNITS = {
  case: { key: (m) => `${m.line} ${m.metal}`, parts: () => [['case', () => import('./case.js'), 'buildCase'], ['crystal', () => import('./case.js'), 'buildCrystal']] },
  crown: { key: (m) => `${m.line} ${m.metal} ${m.stone || 'blue'}`, parts: () => [['crown', () => import('./crown.js'), 'buildCrown']] },
  back: { key: (m) => `${m.line} ${m.metal} ${m.back} ${m.no || ''}`, parts: () => [['back', () => import('./back.js'), 'buildBack']] },
  face: { key: (m) => `${m.line} ${m.dial}`, parts: () => [['dial', () => import('./dial.js'), 'buildDial']] },
  // a group of their own: watch3d/flat.js takes the hands' pictures by hiding every group of the watch but theirs
  hands: { key: (m) => `${m.line} ${faceOf(m.dial).hands}`, parts: () => [['hands', () => import('./hands.js'), 'buildHands']] },
  band: { key: (m) => `${m.line} ${m.metal} ${m.band} ${m.loops || ''} ${m.release || ''} ${steelBand(m) ? m.back : ''}`, parts: (m) => (steelBand(m)
    ? [['bracelet', () => import('./bracelet.js'), 'buildBracelet'], m.back === 'must-auto' ? ['clasp', () => import('./clasp-push.js'), 'buildClasp'] : ['clasp', () => import('./clasp.js'), 'buildClasp']]
    : [['strap', () => import('./strap.js'), 'buildStrap'], ['buckle', () => import('./buckle.js'), 'buildBuckle']]) },
};

/** The build() of a watch: size as sizeOf() makes it (its dims.js), models the versions it is sold in (its models.js). */
export const tank = (size, models) => inVersions({
  size, models, fixed: [], units: UNITS,
  dress({ M }) {
    const { sets, dispose } = makeFinishes(M);
    return { metal: (m) => sets[m.metal], face: (m) => faceOf(m.dial), keep: Object.values(sets), dispose };
  },
});
