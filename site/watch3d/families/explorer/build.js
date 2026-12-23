// The Rolex Explorer in every version Rolex sells of one size: which part files make it, for the index.js of each size's watch.
// Nothing on it is pressed or turned by the reader: no date, no turning bezel, a screwed-down crown. Only the three hands move.
//
// THE PART CONTRACT is the Datejust's (site/watch3d/families/datejust/build.js), whose files make the case, crown, back, bezel, crystal
// and bracelet here. This folder's own:
//   dial.js     'dial'      plate at D.dialZ, print, applied markers up to D.markerTop, the engraved rehaut D.dialR -> D.rehautR (its
//                           mesh is named 'rehaut') and the ledge out to D.ledgeR.
//   hands.js    'hands'     exactly one child per hand ('hour', 'minute', 'seconds') plus 'cap'; each turned only by rotation.z.
//   clasp.js    'clasp'     the folding Oysterlock: everything between pin N of one half and pin N of the other.
// Case, back and crystal are built once. What changes with the metal is in three units: the face, the ring (bezel and crown) and the band.
import { assemble } from '../assemble.js';
import { makeFinish, inMetal } from '../datejust/finish.js';
import { makeRooms, LIGHTS } from '../datejust/rooms.js';
import { keepLight } from './caselight.js';

const PARTS = [
  ['case', () => import('../datejust/case.js'), 'buildCase'],
  ['back', () => import('../datejust/back.js'), 'buildBack'],
  ['crystal', () => import('../datejust/crystal.js'), 'buildCrystal'],
];
const UNITS = {
  face: { key: (m) => m.material, parts: () => [['dial', () => import('./dial.js'), 'buildDial'], ['hands', () => import('./hands.js'), 'buildHands']] },
  ring: { key: (m) => m.material, parts: () => [['crown', () => import('../datejust/crown.js'), 'buildCrown'], ['bezel', () => import('../datejust/bezel.js'), 'buildBezel']] },
  band: { key: (m) => m.material, parts: () => [['bracelet', () => import('../datejust/bracelet.js'), 'buildBracelet'], ['clasp', () => import('./clasp.js'), 'buildClasp']] },
};

// The Datejust's finishes and gold. On a steel Explorer the bracelet's centre row is brushed like the outer ones [R, front]; in gold
// it is polished, as on the Datejust.
const finish = (M, renderer) => {
  const rooms = makeRooms(renderer), F = makeFinish(M, rooms), steel = Object.create(F);
  steel.linkTop = M.brushedAO;
  keepLight(F.case, LIGHTS.case, 'case');       // the flanks and the lugs' bright edges
  keepLight(F.linkSide, LIGHTS.side, 'side');   // the sides of the links and of the clasp
  return { F, dress: (metal) => (metal === 'steel' ? steel : inMetal(F, metal)), dispose: () => rooms.dispose() };
};

/** The build() of a watch: size as explorerSize() makes it (its dims.js), models the versions it is sold in (its models.js). */
export const explorer = (size, models) => assemble(size, models, { parts: PARTS, units: UNITS, finish });
