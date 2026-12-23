// The black fabric strap of the steel and gold watch (79363N-0003 and -0006) and its buckle: Tudor's shared strap (families/tudor/fabric-*.js)
// with this case's figures. Cloth: the row 'blackFleck' of its CLOTHS. The buckle is steel here too.
// [R] 79363n-0003_band-c.png, 29.45 px a mm from the strap's 21.8: frame 32.3 long and 24.0 wide, keepers 23.8, holes 8.05 apart.
import line from '../../families/tudor/fabric-line.js';
import strap from '../../families/tudor/fabric-strap.js';
import buckle from '../../families/tudor/fabric-buckle.js';
import { DEG } from '../../kit/loop.js';
import { GOLD, rivetBand } from './rivet-band.js';
import { BACK } from './back.js';
import { D, lugTop, lugUnder } from './dims.js';

const FIGURES = {
  width: 21.8, barY: 22.5, barZ: 1.3,
  longer: 4.5, rim: 1.1, keeperRim: 1.0, frameLen: 32.34, topBar0: 27.35, midBar: 21.2, foldEdge: 19.0,
  hole: 26.5, holePitch: 8.05, keepers: [-8.4, -16.8], keeperLen: 3.4, tip: -34,
  heading0: -38 * DEG, segments: 61, head: 20, peak: 0.2, spread: 0.4, base: 0.3,
};
const made = new Map();
export const size = {
  D: { ...D, caseUnderR: 20.3, backEdgeR: BACK.plateauR + 0.1 }, lugTop, lugUnder,
  own: (part, name, value) => (name === 'STRAP' ? { ...value, ...FIGURES } : value),
  // the wrist the steel and gold watch's own bracelet closes round
  wrist: () => { const { seam, widest } = rivetBand(GOLD).solveBand().summary; return { inside: seam[1] + GOLD.thickness / 2, widest: widest - GOLD.thickness / 2 }; },
  part: (make) => { if (!made.has(make)) made.set(make, make(size)); return made.get(make); },
};
export const solveStrap = (o) => { const p = size.part(line); return p.solveStrap({ ...p.STRAP, ...o }); };
export const buildStrap = (o) => size.part(strap).buildStrap({ ...o, model: { cloth: 'blackFleck' } });
export const buildBuckle = (o) => size.part(buckle).buildBuckle(o);
