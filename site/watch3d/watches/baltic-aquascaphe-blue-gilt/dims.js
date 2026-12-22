// Baltic Aquascaphe Classic Blue Gilt: every size two parts share. Pure maths, so it loads in node and can be checked
// without a browser. mm; the dial faces +Z, 12 is +Y, 3 is +X, z = 0 the underside of the mid-case at 3 o'clock.
// Marks: [M] Baltic's own figure, [R] read off a picture (research/watch3d/baltic-aquascaphe-blue-gilt.md says which), [E] estimate.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { linkProfile } from '../../kit/link.js';
import { checkBand, placeLink } from '../../kit/knuckle.js';

export const D = {
  bezelD: 39, caseD: 38, lugToLug: 47, height: 13,           // [M] height from the case back to the top of the crystal
  caseR: 19, slotX: 10.08, slotR: 0.6,                       // half the 20 mm between the lugs [M], and the corner by the case
  topLean: 0.17,                                             // [R] the lugs' tops rise this much per mm inward from their outer edge
  stepR: 18.56, stepZ1: 5.2, boreR: 17.7,                    // [R] the round step the bezel sits on; bore [E]
  barY: 21.2, barZ: 0.57, holeR: 0.56,                       // [R] the drilled lug holes
  // crown, its axis along +X at y = 0
  crownZ: 2.7, crownR: 3.48, crownRoot: 3.24, crownTeeth: 31,                 // [R]
  tubeR: 2.4, crownX0: 18.55, coneX: 19.45, knurlX0: 19.65, knurlX1: 21.5, crownX1: 22.25, crownFaceR: 2.9, crownDiscR: 2.53,   // [R]
  // bezel
  toothR: 19.5, notchR: 19.17, teeth: 90, toothPhase: -0.7,  // [R] phase in degrees clockwise from 12
  toothZ0: 5.96, toothZ1: 7.58, bevelR: 18.93, bevelZ: 8.33,   // [R]
  insertR1: 18.55, insertZ1: 8.53, insertR0: 15.75, insertZ0: 8.9, ringR0: 15.2, ringZ: 8.97,   // [R]
  bezelClicks: 120,                                          // [M]
  // crystal: outer skin glassZ(r) below; inside [E]
  glassR: 15.1, glassZ0: 8.75, apexZ: 10.72, glassInR: 14.75, glassInZ: 9.25,
  // dial, drawn where it is seen: the crystal here does not bend light, so it lies higher than it must in the metal [R]
  dialR: 14.6, dialZ: 5.5, plateZ: 5.12, trackR: 14.1,       // plateZ: the lume plate seen through 3, 6 and 9 [E]
  hourZ: 5.95, minuteZ: 6.3, secondsZ: 6.64, hubZ: 6.95,     // undersides of the hands and the top of the pinion [E]
  // case back
  backZ: -2.28, backR: 17.5, backFlatR: 15.9,                // [R]
};

const lerp = (T, v) => { let i = 1; while (i < T.length - 1 && v > T[i][0]) i++; const [a, p] = T[i - 1], [b, q] = T[i]; return p + (q - p) * Math.min(1, Math.max(0, (v - a) / (b - a))); };
/** A smooth curve through a table of [x, y] (monotone cubic), so no kink shows in polished or brushed steel. */
function curve(T) {
  const n = T.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((T[i + 1][1] - T[i][1]) / (T[i + 1][0] - T[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (x) => {
    if (x <= T[0][0]) return T[0][1]; if (x >= T[n - 1][0]) return T[n - 1][1];
    let i = 0; while (x > T[i + 1][0]) i++;
    const h = T[i + 1][0] - T[i][0], t = (x - T[i][0]) / h, a = t * t * (3 - 2 * t), b = t * (1 - t) ** 2, c = t * t * (t - 1);
    return T[i][1] * (1 - a) + T[i + 1][1] * a + h * (b * m[i] + c * m[i + 1]);
  };
}
/** Half the case's width at a height y on the dial: a circle of 38 mm that runs out into the lugs. [R] */
const LUG = curve([[8, 17.234], [9, 16.88], [10, 16.5], [11, 16.08], [12.7, 15.35], [13.5, 15.02], [15, 14.42], [17, 13.78], [18.9, 13.27], [20.8, 12.78], [22.3, 12.4], [23.5, 12.1]]);
export const flankX = (y) => { const a = Math.abs(y); return a <= 8 ? Math.sqrt(D.caseR ** 2 - a * a) : LUG(a); };
/** The upper edge of the flank, and its lower edge. Past y = 22 the lug's end curls down. [R] */
const EDGE = curve([[0, 4.67], [8, 4.63], [12.2, 4.5], [13.9, 4.23], [15.1, 3.99], [16.3, 3.7], [17.5, 3.4], [18.65, 3.1], [19.8, 2.81], [21, 2.44], [21.6, 2.18], [22.2, 1.78], [22.65, 1.25], [23, 0.45], [23.3, -0.45], [23.5, -1.2]]);
const UNDER = curve([[0, 0], [13, 0], [15, -0.04], [17.2, -0.2], [19.8, -0.68], [21.6, -1.06], [23.5, -1.45]]);
export const edgeZ = (y) => EDGE(Math.abs(y));
export const underZ = (y) => UNDER(Math.abs(y));
export const topZ = (x, y) => edgeZ(y) + D.topLean * Math.max(0, flankX(y) - Math.abs(x));
/** The crystal's outer skin. [R] fitted to the clear edge of side.png: measured in the same way it comes out up to 0.12 mm lower than there from 8 to 14 mm out */
export const glassZ = (r) => D.glassZ0 + (D.apexZ - D.glassZ0) * (1 - Math.min(1, r / D.glassR) ** 4.9) ** 0.7;

// ---- the end link: its top runs on from the lugs' inner edges and rolls down at the far end
export const END = { x: 9.95, y1: 23.3, stubY: 20.1, underZ: -1.0, innerR: 19.02 };   // [R]
export const endTop = (y) => topZ(D.slotX, Math.min(y, 22)) - Math.max(0, y - 22) * 0.42;

// ---- the beads-of-rice bracelet. Seven columns: a brushed edge link, five polished beads, a brushed edge link. The edges
// and beads 2 and 4 are one rigid row (A), beads 1, 3 and 5 the next (B), half a link on. The chain has a joint every half
// link: piece j spans joint j to joint j + 1 and overlaps its neighbours. Piece 0 is a row B, held in the end link.
export const BAND = {
  link: 6.19, pitch: 3.095,          // [R]
  links12: 10, links6: 8,            // [R] edge links on each half, the way round of Baltic's three-quarter picture
  pinned12: 5, pinned6: 2,           // [R] of them, counted from the clasp, held by a pin so that they can be taken out
  segments: 21,                      // joints of the 12 o'clock half: 2 x 10 + the row that runs in under the clasp
  head: 14,                          // solved below
  claspSpan: 28.6,                   // from the last joint of one half to the last joint of the other, inside the clasp
  pin0: [21.7, 1.22], heading0: -26 * DEG,                   // [R]
  up: 1.45, down: 1.45,              // [R] 2.9 thick
  edgeLen: 6.06, bead: 2.19, beadLen: 5.62, beadUp: 1.45, beadDown: 1.25, beadsX: 5.49,   // [R] heights [E]
  maxTurn: 17 * DEG,
};
/** How each half drapes, fitted so that from in front it reaches about as far as on Baltic's picture (31.6 mm at 12, 34.5 at 6) with
 *  the clasp level: 34.3 and 35.2. [E] */
export const SHAPE = {
  6: { peak: 0.42, spread: 0.36, second: 0.35, peak2: 0.86, spread2: 0.25, base: 0.5 },
  12: { peak: 0.33, spread: 0.4, second: 0.35, peak2: 0.86, spread2: 0.25, base: 0.9 },
};
/** The name the loop check looks for. */
export const BRACELET = BAND;
/** Outer side of the edge links, s mm along from joint 0: they step in over the first four. [R] */
const EDGES = [[-9, 9.92], [1.8, 9.84], [7.6, 9.62], [7.9, 9.58], [13.8, 9.28], [14.0, 9.24], [20.0, 9.0], [20.2, 8.98], [26, 8.86], [32, 8.78], [999, 8.78]];
export const edgeX = (s) => lerp(EDGES, s);
/** Pieces of one half: { j, row: 'A' | 'B' }. */
export const pieces = (n) => Array.from({ length: n }, (_, j) => ({ j, row: j % 2 ? 'A' : 'B' }));

const mid = BAND.pitch / 2;
/** Side profiles in a piece's own frame: y along the band from its first joint, z away from the wrist. [R] an oval, 2 to 1 */
export const PROFILE = {
  edge: linkProfile({ y0: mid - BAND.edgeLen / 2, y1: mid + BAND.edgeLen / 2, up: BAND.up, down: BAND.down, crown: 0.16, endAlong: 1.85, endDown: 1.22, sq: 2.1, underR: 1.25, nEnd: 10, nUnder: 6, step: 0.8 }),
  bead: linkProfile({ y0: mid - BAND.beadLen / 2, y1: mid + BAND.beadLen / 2, up: BAND.beadUp, down: BAND.beadDown, crown: 0.02, endAlong: BAND.beadLen / 2 - 0.02, endDown: 1.2, sq: 2.5, underR: 1.05, nEnd: 16, nUnder: 5, step: 0.7 }),
};

// ---- the clasp: cover length and width, how far its top stands from the joints' line, its walls' depth, and its bow
export const CLASP = { len: 31.5, width: 19.75, middle: 14.5, tongue: 1.9, up: 2.25, low: -2.55, bowR: 60 };   // [R], bow [E]

let solved = null;
/**
 * Both halves: { halves: { 12: L, 6: L }, clasp: { y, z }, failures, summary }. Each L is in its own (y, z) frame with y away
 * from the case; the 6 o'clock half is drawn turned half a turn about the watch's axis. The clasp's share between the
 * halves is found so that both reach it at the same height: it lies level, off the middle toward 6 (8 links against 10).
 */
export function solveBand(over = {}) {
  if (solved && !Object.keys(over).length) return solved;
  const o = { ...BAND, ...over }, failures = [];
  const n6 = o.segments + 2 * (o.links6 - o.links12), half = (n, head) => solveLoop({ ...o, ...SHAPE[n === n6 ? 6 : 12], ...over, segments: n, head });
  const gap = (h) => { try { return half(o.segments, h).seam[1] - half(n6, o.claspSpan - h).seam[1]; } catch (e) { return NaN; } };
  let best = null;
  for (let h = 2; h < o.claspSpan - 2; h += 0.2) { const g = gap(h), k = gap(h + 0.2); if (Number.isFinite(g) && Number.isFinite(k) && g * k <= 0) { best = [h, h + 0.2]; break; } }
  if (!best) { failures.push('the two halves never reach the clasp at one height'); best = [o.claspSpan / 2, o.claspSpan / 2]; }
  let [lo, hi] = best; const flo = gap(lo);
  for (let i = 0; i < 50 && hi > lo; i++) { const m = (lo + hi) / 2; if (gap(m) * flo > 0) lo = m; else hi = m; }
  const L12 = half(o.segments, lo), L6 = half(n6, o.claspSpan - lo), halves = { 12: L12, 6: L6 }, summary = {};
  const off = L12.seam[1] - L6.seam[1];
  if (Math.abs(off) > 0.02) failures.push(`the clasp is not level: ${off.toFixed(3)} mm`);
  for (const [name, L] of Object.entries(halves)) {
    failures.push(...checkLoop(L).map(f => `${name} o'clock half: ${f}`));
    L.pins.forEach((p, k) => { if (p[1] + o.up > D.backZ && Math.abs(p[0]) < 19.5) failures.push(`joint ${k} of the ${name} o'clock half sits inside the case`); });
    const polys = (row, prof) => pieces(L.pins.length - 1).filter(r => r.row === row).map(r => placeLink(L, r.j, prof));
    const c = checkBand(L, { outer: polys('A', PROFILE.edge), centre: [...polys('A', PROFILE.bead), ...polys('B', PROFILE.bead)], thickness: o.up + o.down, from: 1.2 });
    failures.push(...c.failures.map(f => `${name} o'clock half: ${f}`));
    summary[name] = { links: (L.pins.length - 2) / 2, turnsDeg: L.turns.map(t => +(-t / DEG).toFixed(1)), ripple: c.ripple.worst, step: c.step, mismatch: c.mismatch };
  }
  const y12 = L12.pins.at(-1)[0], y6 = -L6.pins.at(-1)[0];
  const S = { halves, clasp: { y: (y12 + y6) / 2, z: L12.pins.at(-1)[1] }, failures, summary: { ...summary, head12: +lo.toFixed(2), length: +(L12.length + L6.length).toFixed(1), widest: +Math.max(...L12.pins.map(p => p[0]), ...L6.pins.map(p => p[0])).toFixed(2) } };
  if (!Object.keys(over).length) solved = S;
  return S;
}

/** What the watch reports about its band, plain numbers and lists (tools/watch3d-loopcheck.mjs reads these names). */
export const bandReport = (S) => ({ failures: S.failures, pin0: S.halves[12].pins[0], seam: S.halves[12].seam, pins: S.halves[12].pins.length + S.halves[6].pins.length, links: BAND.links12 + BAND.links6, length: S.summary.length, clasp: S.clasp, ...S.summary });

/** Everything that must fit. Returns the failures, one line each. */
export function checkDims() {
  const bad = [], near = (a, b, tol, what) => { if (!(Math.abs(a - b) <= tol)) bad.push(`${what}: ${a.toFixed(3)}, wanted ${b}`); };
  near(2 * D.toothR, D.bezelD, 0.01, 'width over the bezel');
  near(2 * flankX(0), D.caseD, 0.01, 'width of the case');
  near(flankX(8.001), flankX(7.999), 0.02, 'the lug leaves the case smoothly');
  near(D.apexZ - D.backZ, D.height, 0.005, 'height');
  near(D.insertZ0 + 0.07 - D.backZ, 11.2, 0.25, 'height without the glass (11 by Baltic, 11.2 on the picture)');
  if (2 * D.slotX < 20.05) bad.push('the lug gap is under 20 mm');
  if (END.x > D.slotX - 0.05) bad.push('the end link does not fit between the lugs');
  if (edgeZ(23.5) - underZ(23.5) < 0.1) bad.push('the lug tip has no thickness');
  if (D.stepR >= D.caseR || D.stepZ1 <= edgeZ(0) + 0.2) bad.push('the step under the bezel is hidden');
  if (D.toothZ0 < D.stepZ1 + 0.1) bad.push('the bezel rubs on the case');
  if (D.crownZ + D.crownR > D.toothZ0 + 0.35 || D.knurlX0 < D.toothR + 0.1) bad.push('the crown touches the bezel');
  if (D.insertZ1 <= D.bevelZ || glassZ(D.ringR0) > D.ringZ + 0.6) bad.push('bezel and crystal are out of order');
  if (D.plateZ > D.dialZ - 0.25) bad.push('the lume plate is not below the dial');
  if (D.hourZ < D.dialZ + 0.3 || D.minuteZ < D.hourZ + 0.3 || D.secondsZ < D.minuteZ + 0.3) bad.push('two hands touch');
  if (D.hubZ + 0.2 > D.glassInZ) bad.push('the hands touch the crystal');
  if (D.dialR > D.glassInR || D.trackR > D.dialR - 0.2) bad.push('the dial is wider than its opening');
  if (D.backFlatR >= D.backR) bad.push('the case back is out of order');
  bad.push(...solveBand().failures.map(f => `band: ${f}`));
  return bad;
}
