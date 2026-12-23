// This watch as a "size" for the shared Oyster parts (site/watch3d/families/datejust/band.js and bracelet.js): the few measures
// of the case they ask for, all from dims.js, and the figures of this bracelet that differ from the Datejust 41's, which stand
// in those files. Pictures: F, Rolex's front of 126710BLNR-0003; S, its side view of the same watch.
import { D as CASE, lugSlope, lugTop, lugUnder, flankX, underLugTop } from './dims.js';

const WALL_R = 19.45;      // case.js: the round wall of the case between the lugs
const DEG = Math.PI / 180;

/** wallY: where that wall stands beside a lug. The end link is cut square there, so its corners end inside the round wall too. */
const D = { ...CASE, lugTipUnder: lugUnder(CASE.lugTipY), wallY: Math.sqrt(WALL_R ** 2 - (CASE.lugGap / 2) ** 2) };

const thick = 1.55, topGap = 0.10, pinBaseY = 25.1;   // [R] S: a link is 3.0 to 3.1 thick; the first screw lies 0.1 outside the lug tip

const tables = {
  band: {
    BAND: {
      topGap, pinBaseY, thicknessUp: thick, thicknessDown: thick,
      pin0: underLugTop(pinBaseY, topGap + thick),
      heading0: -46 * DEG, heading0Lower: -46 * DEG,   // [R] S has -50 above and -47 below, F -40 and -28: one lie for both halves
      widthLug: 19.94,       // 0.03 clear of each lug
      minTurn: 12 * DEG,
    },
    SEAM_INSIDE: [1.3, 1.8],   // [R] F: with the seam 1.55 inside the lug tip it lies on Rolex's, above and below the case
  },
  bracelet: {
    LINK_W0: 19.55, LINK_TAPER: 0.132, TAPER_TO: 27,   // [R] F: 19.5 at the first seam, 18.1 one link on
    SLOT: { x: 7.6, y0: 19.7, y1: 20.95 },             // [R] turning view, frame 0052: 3 mm in from the end link's end
  },
};

/** A measured figure of a shared part file: this watch's own where the table above has one, else the value written there. */
function own(part, name, value) {
  const given = tables[part]?.[name];
  if (given === undefined) return value;
  return typeof value === 'object' && !Array.isArray(value) ? { ...value, ...given } : given;
}

const made = new Map();
export const size = {
  D, own, lugTop, lugSlope, lugUnder, underLugTop, flankX,
  /** The shared part file made for this watch: make is its default export. */
  part: (make) => { if (!made.has(make)) made.set(make, make(size)); return made.get(make); },
};
