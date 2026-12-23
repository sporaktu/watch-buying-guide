// The folding Oysterlock of the GMT-Master II on the Oyster bracelet: the shared clasp (site/watch3d/kit/oysterlock.js, which says
// what is where) in this watch's band and finishes. The raised centre of the cover, the catch and the block is polished, and so is
// the coronet, all in the metal of the centre links; the strips beside it are brushed and the walls polished, in the metal of the
// case [R, Rolex's turning view of 126711CHNR, frame 0078].
import { OYSTERLOCK, oysterlock } from '../../kit/oysterlock.js';
import band from '../../families/datejust/band.js';
import { coronet } from '../../families/datejust/coronet.js';
import { size } from './oyster-size.js';

/** The middles of the coronet's five balls, from right to left: they stand where Rolex's coronet has them, set to the width asked for. */
function ballsAt(h, w, cy) {
  const [middle, r1, r2, l1, l2] = coronet(h, 0, cy).balls, reach = r2[0] + r2[2], k = w / 2 / reach;
  return [r2, r1, middle, l1, l2].map(([x, y]) => [x * k, y]);
}

const own = size.part(band), CLASP = {
  ...OYSTERLOCK, bandHalf: own.BAND.rowCentre / 2 - 0.04,
  cover: [OYSTERLOCK.cover[0], 18.55],          // [R] frame 0104: 0.4 to 0.6 longer than the Explorer II's, and past the ends of the last link's outer bars (18.2)
  endLow: 1.62, wall: 0.48, corner: 0.14,       // [R] same frame: those bars run in under the cover's end; [E] so the end stops just above them, and the walls stand outside the 15.6 wide band
  raise: 0.45,                                  // [R] turning view, frame 0104: the wall of the polished centre is 0.45 to 0.5 tall
  scoop: { half: 4.1, long: 2.3, deep: 1.0 },   // [R] the hollow is nearly as wide as the polished centre, and 2.0 to 2.3 long
};
const clasp = oysterlock({ band: own, CLASP, ballsAt, split: true });

const inCentre = (list) => list.flat(Infinity).filter(g => g.userData.centre), beside = (list) => list.flat(Infinity).filter(g => !g.userData.centre);

/** M: the metal of the case; G: that of the centre links, the same object where the watch has one metal. F: the polished faces (metals.js). */
export function buildClasp({ M, G = M, F, report }) {
  return clasp.buildClasp({
    report,
    parts: (g) => [
      ['clasp strips and knuckles, brushed', M.brushedAO, [beside(g.brushed), g.knuckles], true],
      ['clasp centre, polished', F?.claspTop, inCentre(g.brushed), true],
      ['clasp centre, edges and coronet', F?.claspEdge, [inCentre(g.edges), g.gleam, g.coronet], true],
      ['clasp walls, polished', F?.linkSide, [beside(g.edges), g.sides], true],
      ['clasp inside', M.brushedAO, [beside(g.inside), ...(G === M ? [inCentre(g.inside)] : [])]],
      ...(G === M ? [] : [['clasp inside, centre', G.brushedAO, inCentre(g.inside)]]),
      ['clasp blades', M.satin, g.satin],
      ['clasp blades, edges and hinges', F?.bodyEdge, g.polished],
      ['clasp dark', M.gasket, g.dark],
    ],
  });
}
