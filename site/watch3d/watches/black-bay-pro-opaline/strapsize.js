// The Black Bay Pro as Tudor's shared straps take it (families/tudor/): the case they go round, the lugs they sit between, the wrist the
// bracelet leaves, and the figures that are this watch's own. Pure maths, loads in node.
import { DEG } from '../../kit/loop.js';
import { D, lugTop, lugUnder } from './dims.js';
import { BAND, solveBand } from './band.js';

const TABLES = {
  // The fabric strap's line. The case back is nearly as wide as the case, so the cloth drops steeply behind the bars: the shared
  // default found no way round it. The ring's four figures come from a search for the depth and width of the bracelet's wrist.
  strapband: { STRAP: { barY: 21.34, barZ: 1.0, air: 0.14, steep: 1.45, easeR: 1.4, segments: 69, heading0: -35 * DEG, peak: 0.15, spread: 0.4, base: 0.3,
    frameLen: 29.4 } },         // [R] up to the top of the buckle's raised plate
  // [R] m79470-0002's band picture, 28.5 px a mm: the Pro's buckle is not the Ranger's. A raised plate with the shield engraved in it stands on
  // the top bar, and the shoulders beside it fall in straight lines.
  buckle: { FRAME: { rim: 1.42, shoulder: 27.2, edge: [[0, 28.3], [4.9, 28.0], [6.6, 27.75], [8.4, 27.45], [9.9, 27.22]], slot: 1.12, slotEnd: 24.6, tongue: 0.91, tip: 24.2,
    plate: { half: 5.05, a1: 29.4, corner: 0.8, up: 0.35 },   // up is [E]
    shield: { h: 3.86, w: 3.1, a: 27.05 } } },
};

export const size = {
  // Not the case's own circle: the least round box and cone the cloth must stay out of. Between the lugs the wall is at 18.7 and the
  // back's ring at 18.2, z -1.35, its flat face at 14.25: a straight slant from 19.1 to 17.0 holds all of the back's corners.
  D: { caseUnderR: 19.1, caseTop: D.caseTop, backR: 19.09, backEdgeR: 17.0, backZ: D.backZ, bezelR: D.bezelR, lugGap: D.lugGap, wallR: 18.7 },
  lugTop, lugUnder,
  wrist: () => { const s = solveBand().summary, r = BAND.thickness / 2; return { inside: s.seam[1] + r, widest: s.widest - r }; },
  own(part, name, value) {
    const given = TABLES[part]?.[name];
    if (given === undefined) return value;
    return value && typeof value === 'object' && !Array.isArray(value) ? { ...value, ...given } : given;
  },
  part: ((made) => (make) => { if (!made.has(make)) made.set(make, make(size)); return made.get(make); })(new Map()),
};
