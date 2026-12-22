// The Milanaise as numbers: where it runs round the wrist, where each row of wire and each bar of the clasp sits. Pure maths (no
// three.js), so node loads and checks it. bracelet.js (the mesh) and clasp.js (the eight bars and the butterfly) both build from
// one solveBand(), which is how they meet.
//
// The bracelet runs on one closed curve in the (y, z) plane, measured by u in mm: u = 0 at the 12 o'clock spring bar, u = half at
// the middle of the clasp under the wrist, u = 2 half at the 6 o'clock bar. The curve is the middle of the mesh's thickness.
//   0 .. tubeR            the tube round the spring bar
//   mesh0 .. mesh1        rows of wire, `row` apart; each next row is moved half a turn sideways, so that they hook into each other
//   mesh1 .. half         four solid bars, `bar` apart
// The 6 o'clock half is the same, mirrored.
// Sources: [M] maker; [R] milanaise-flieger40sg-p3202.png, -2, -3 (the same bracelet in 20 mm on a 40 mm Stowa) and
// bracelet-milanaise.png; [E] estimate.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { D } from './dims.js';

export const BRACELET = {
  pitch: 1, segments: 66, head: 4,         // the curve's own steps, not links: 70 mm a half [E, a 185 mm wrist]
  pin0: [D.barY, D.barZ],
  heading0: -50 * DEG,                     // [E] the mesh leaves the lugs along the slope of their tips
  peak: 0.2, spread: 0.17, second: 0.2, peak2: 0.62, spread2: 0.16, base: 0.4, maxTurn: 7 * DEG,
  // the mesh
  width: 20.9,           // [R] 19.0 on the 20 mm one: 0.55 of air each side of the lugs, ground flat at its edges
  turn: 3.49,            // [R] one turn of a wire across the band: two columns of ovals, eleven of them in 19.0
  row: 1.425,            // [R] from one row of wire to the next; the ovals of one column repeat every second row, 2.85
  thick: 3.3,            // [R] outer face to inner face, both ground flat
  wire: 1.25,            // [R] the wire's thickness: the ovals are 1.2 to 1.3 wide
  tubeR: 1.65,           // [R] 3.45 across on the 20 mm one, here kept inside the lug's own height
  tubeW: 21.7,           // [R] fills the gap between the lugs
  // the clasp
  bars: 4, bar: 4.6,     // [R] eight solid bars, four a side
  barW: 20.6, barT: 3.5, // [R]
};

/** S: everything bracelet.js and clasp.js need. S.failures lists what is wrong with it, empty when nothing is. */
export function solveBand(spec = {}) {
  const o = { ...BRACELET, ...spec }, L = solveLoop(o), failures = checkLoop(L).slice();
  const N = o.segments, half = N * o.pitch + o.head;
  const dir = L.pins.map((_, k) => ((k === 0 ? L.heading[0] : L.heading[k - 1]) + (k === N ? L.headHeading : L.heading[k])) / 2);
  const side = (u) => {
    if (u >= N * o.pitch) return { P: [L.pins[N][0] - (u - N * o.pitch), L.pins[N][1]], th: -Math.PI };
    const k = Math.min(N - 1, Math.floor(Math.max(0, u) / o.pitch)), f = Math.max(0, u) / o.pitch - k, a = L.pins[k], b = L.pins[k + 1];
    return { P: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], th: dir[k] + (dir[k + 1] - dir[k]) * f };
  };
  /** The curve at u: a point, the unit tangent towards larger u and the unit normal away from the wrist, all (y, z). */
  const loop = (u) => {
    const m = u > half, q = side(m ? 2 * half - u : u), c = Math.cos(q.th), s = Math.sin(q.th);
    return m ? { P: [-q.P[0], q.P[1]], T: [c, -s], N: [s, c] } : { P: q.P, T: [c, s], N: [-s, c] };
  };
  const mesh1 = half - o.bars * o.bar, rows = Math.floor((mesh1 - o.tubeR + 0.6) / o.row), mesh0 = mesh1 - (rows - 0.5) * o.row;
  /** Where the 12 o'clock half's rows of wire lie; row k is moved half a turn sideways when k is odd. */
  const rowU = Array.from({ length: rows }, (_, k) => mesh0 + k * o.row);
  /** The hinges of the bars on that half, from the mesh to the seam: bar k runs from hinge[k] to hinge[k + 1]. */
  const hinge = Array.from({ length: o.bars + 1 }, (_, k) => mesh1 + k * o.bar);

  const need = (ok, text) => { if (!ok) failures.push(text); };
  const angle = (a, b) => Math.acos(Math.min(1, loop(a).T[0] * loop(b).T[0] + loop(a).T[1] * loop(b).T[1])) / DEG;
  need(o.width <= D.lugGap - 0.4 && o.tubeW <= D.lugGap - 0.1, 'the bracelet is wider than the gap between the lugs');
  need(D.barY - o.tubeR >= D.bandR + 0.1, 'the tube runs into the case');
  need(mesh0 >= o.tubeR - o.wire && mesh0 <= o.tubeR + o.row, `the first row of wire does not meet the tube (${mesh0.toFixed(2)})`);
  need(2 * o.row > o.wire + 0.1, 'the wires of one column run into each other');
  for (let k = 1; k < rows; k++) need(angle(rowU[k - 1], rowU[k]) <= 10, `rows ${k} and ${k + 1} turn by ${angle(rowU[k - 1], rowU[k]).toFixed(1)} degrees, more than the mesh gives`);
  for (let k = 1; k < o.bars; k++) need(angle(hinge[k] - o.bar / 2, hinge[k] + o.bar / 2) <= 9, `bars ${k} and ${k + 1} of the clasp turn by ${angle(hinge[k] - o.bar / 2, hinge[k] + o.bar / 2).toFixed(1)} degrees`);
  for (let u = 3; u < half; u += 1) {
    const q = loop(u), y = Math.abs(q.P[0] - q.N[0] * o.thick / 2), h = q.P[1] - q.N[1] * o.thick / 2;
    if (y < D.backR && h > D.backZ - 0.5) failures.push(`the bracelet runs into the case back at u ${u}`);
  }
  const at = (u) => loop(u).P.map((v) => +v.toFixed(2));
  const widest = Math.max(...rowU.map((u) => loop(u).P[0])) + o.thick / 2;
  const summary = { half, rows, mesh0: +mesh0.toFixed(2), mesh1: +mesh1.toFixed(2), bottomZ: at(half)[1], claspEnd: at(mesh1), claspTilt: +angle(mesh1, half).toFixed(1), widest: +widest.toFixed(2), most: +Math.max(...L.turns.map((t) => Math.abs(t) / DEG)).toFixed(2) };
  /** What bracelet.js puts in report.bracelet, for tools/watch3d-loopcheck.mjs. */
  const checked = { failures, pin0: L.pins[0], seam: L.seam, pins: 2 * L.pins.length, links: 2 * rows + 2 * o.bars, length: 2 * half, maxTurnDeg: summary.most, widthAtLug: o.width, widthAtClasp: o.barW };
  return { o, L, half, loop, rowU, hinge, mesh0, mesh1, failures, summary, checked };
}
