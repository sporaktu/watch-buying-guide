// The strap as numbers: where it runs round the wrist, how wide and thick it is, and where its folding clasp, holes, loops and stitches
// sit. Pure maths (no three.js, no canvas), so node loads and checks it. strap.js (the leather) and clasp.js (the white gold fold-over
// clasp) both build from one solveStrap(), which is how they meet. Both versions' straps, the navy calfskin and the brown alligator, take
// this one path: the maker's pictures show the same cut.
//
// Everything lies on one closed curve in the (y, z) plane, measured by u in mm: u = 0 at the 12 o'clock spring bar, u = half at the bottom
// of the wrist, u = 2 half at the 6 o'clock bar.
//   short piece  from the 12 o'clock bar to the clasp's hinge bar P (u = uP), its end folded round it; it carries the two loops
//   long piece   from the 6 o'clock bar the other way, by its own s = 2 half - u. It lies on the curve until the folded blades begin, climbs onto
//                them, passes under the clasp's round cover, which is pinned through one of its holes, comes out over P and lies on the short
//                piece from there to its tip, under the two loops
// Sources: [R] clasp, the maker's pictures of both clasps closed (the cover's ring is 1.17 times the strap's width there); [R] front, side as in
// dims.js; [E] estimate.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';

const STRAP = {
  pitch: 1, segments: 63, head: 17,          // half the loop is 80: it closes round a 193 mm wrist
  heading0: -42 * DEG,      // [E] the strap leaves the lugs pointing down by this much; the side picture has it at about 50 on a wrist-less, laid-out strap
  peak: 0.24, spread: 0.2, second: 0.25, base: 0.35, maxTurn: 6.5 * DEG,
  width: 20, end: 16,       // [R] front; [R] clasp: 16 beside a ring of 18.7
  air: 0.08, taper: 72,
  wrapY: 1.75, wrapUp: 1.55, wrapDown: 1.45,  // [E] the fold round the spring bar
  top: 1.75, under: 1.45,   // [R] side: 3.2 thick beside the lugs, padded
  endTop: 1.05, endUnder: 0.9,                // [E] thinner towards the clasp
  short: 70, long: 118,     // [E]
  tip: 15,                  // [R] clasp (010): the long piece narrows to its rounded point over this
  stitchIn: 1.9,            // [R] front: the row's distance from the edge
  stitch: 3.6,              // [R] clasp (001): from hole to hole
  stitchAt: 6.5,            // [R] front: the first stitch, this far from the bar
  pivotR: 0.7, foldR: 1.35, // [E]
  gap: 0.1,
  bladeTop: 0.35, bladeT: 1.5,  // [E] the two folded blades under the long piece: their outer face over the curve, and both together this thick
  claspLen: 30,             // [E] from P to the folded blades' far end
  pinAt: 11.2,              // [E] the clasp's pin, in the middle of the round cover, this far on from P
  ringR: 9.35, ringIn: 6.35,    // [R] clasp: the round cover, outside and inside
  holes: [56, 63.6, 71.2, 78.8, 86.4, 94], holeR: 0.95, inUse: 3,   // [R] clasp: 7.6 apart; [E] where they begin
  loops: [11.5, 20.5], loopW: 6.2, loopT: 1.2,                            // [R] clasp (010): the two loops' middles back from P, and their width
};

const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

/** S: everything strap.js and clasp.js need. S.failures lists what is wrong with it, empty when nothing is. */
export function solveStrap(D, spec = {}) {
  const o = { ...STRAP, ...spec }, L = solveLoop({ ...o, pin0: [D.barY, D.barZ] }), failures = checkLoop(L).slice();
  const N = o.segments, half = N * o.pitch + o.head;
  /** Full width of either piece at s from its bar, before the tip's own shape. */
  const width = (s) => { const a = o.width - 2 * o.air; return a + (o.end - a) * smooth(Math.max(0, s) / o.taper); };
  /** Half width of the long piece at s: the taper, then the tip. */
  const longHalf = (s) => { const w = width(s) / 2, t = (s - (o.long - o.tip)) / o.tip; return t <= 0 ? w : t >= 1 ? 0 : w * (1 - t ** 2.1) ** 0.62; };
  /** A piece's outer face above its line and its lining below it, at s from its bar. */
  const faces = (s) => { const e = smooth((s - 10) / 44); return { top: o.top + (o.endTop - o.top) * e, under: o.under + (o.endUnder - o.under) * e }; };

  // the closed curve: a point, the unit tangent towards larger u and the unit normal away from the wrist, all (y, z)
  const dir = L.pins.map((_, k) => ((k === 0 ? L.heading[0] : L.heading[k - 1]) + (k === N ? L.headHeading : L.heading[k])) / 2);
  const side = (u) => {
    if (u >= N * o.pitch) return { P: [L.pins[N][0] - (u - N * o.pitch), L.pins[N][1]], th: -Math.PI };
    if (u < 0) { const c = Math.cos(dir[0]), s = Math.sin(dir[0]); return { P: [L.pins[0][0] + u * c, L.pins[0][1] + u * s], th: dir[0] }; }
    const k = Math.min(N - 1, Math.floor(u / o.pitch)), f = u / o.pitch - k, a = L.pins[k], b = L.pins[k + 1];
    return { P: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], th: dir[k] + (dir[k + 1] - dir[k]) * f };
  };
  const loop = (u) => {
    const m = u > half, q = side(m ? 2 * half - u : u), c = Math.cos(q.th), s = Math.sin(q.th);
    return m ? { P: [-q.P[0], q.P[1]], T: [c, -s], N: [s, c] } : { P: q.P, T: [c, s], N: [-s, c] };
  };
  const uP = o.short, sP = 2 * half - uP, holeS = o.holes.slice(), uPin = uP + o.pinAt, uEnd = uP + o.claspLen;

  /** How far the long piece's line is lifted off the curve at its s: none, up onto the blades, over the fold round P, then on the short piece. */
  const onShort = (s) => faces(2 * half - s).top + o.gap + faces(s).under;
  const overP = o.foldR + o.gap + faces(sP).under, sEnd = 2 * half - uEnd, onBlades = (s) => o.bladeTop + o.gap + faces(s).under;
  const lift = (s) => {
    if (s <= sEnd - 5) return 0;
    if (s <= sEnd) return onBlades(s) * smooth((s - sEnd + 5) / 5);
    if (s <= sP - 5) return onBlades(s);
    if (s <= sP) return onBlades(s) + (overP - onBlades(s)) * smooth((s - sP + 5) / 5);
    return onShort(s) + (overP - onShort(s)) * (1 - smooth((s - sP) / 7));
  };
  const shortLine = (s) => loop(s);
  const longLine = (s) => {
    const q = loop(2 * half - s), l = lift(s), dl = (lift(s + 0.05) - lift(s - 0.05)) / 0.1;
    let T = [-q.T[0] + q.N[0] * dl, -q.T[1] + q.N[1] * dl]; const n = Math.hypot(...T); T = [T[0] / n, T[1] / n];
    let Nn = [T[1], -T[0]]; if (Nn[0] * q.N[0] + Nn[1] * q.N[1] < 0) Nn = [-Nn[0], -Nn[1]];
    return { P: [q.P[0] + q.N[0] * l, q.P[1] + q.N[1] * l], T, N: Nn };
  };

  const need = (ok, text) => { if (!ok) failures.push(text); };
  need(width(0) <= 2 * D.lugIn - 0.05, 'the strap is wider than the gap between the lugs');
  // the fold round the spring bar is half an ellipse: it must clear the case and its cover at every height it reaches
  const c0 = Math.cos(dir[0]), s0 = Math.sin(dir[0]), backR = Math.max(...D.cover.map((p) => p[0]));
  let least = 9; for (let w = 0; w <= 180; w += 5) { const h = Math.cos(w * DEG), a = Math.sin(w * DEG) * o.wrapY, b = h * (h > 0 ? o.wrapUp : o.wrapDown), y = D.barY - a * c0 - b * s0, z = D.barZ - a * s0 + b * c0; least = Math.min(least, y - (z > 0 ? D.bodyR(z) : backR)); }
  need(least >= 0.1, `the strap's fold is ${least.toFixed(2)} from the case`);
  need(Math.abs(L.seam[0]) < 0.01, 'the loop does not close');
  // the clasp is rigid and the strap is not: under the round cover the leather may bend away from it by no more than a hair
  const q0 = loop(uPin - o.ringR), q1 = loop(uPin + o.ringR), qm = loop(uPin), bend = Math.abs(((q0.P[0] + q1.P[0]) / 2 - qm.P[0]) * qm.N[0] + ((q0.P[1] + q1.P[1]) / 2 - qm.P[1]) * qm.N[1]);
  need(bend < 0.6, `the strap bends ${bend.toFixed(2)} mm away under the clasp's cover`);
  need(Math.abs(uPin - half) < 6, `the clasp sits ${(uPin - half).toFixed(1)} from the bottom of the wrist`);
  need(Math.abs(holeS[o.inUse] - (2 * half - uPin)) < 0.4, `the hole in use is ${(holeS[o.inUse] - 2 * half + uPin).toFixed(2)} mm from the clasp's pin`);
  need(sP + o.loops[1] + o.loopW / 2 <= o.long - 1, 'the long piece does not reach through both loops');
  need(o.loops[0] - o.loopW / 2 > 1 && o.pinAt - o.ringR > 1, 'the loops and the cover do not leave P free');
  need(holeS[holeS.length - 1] <= o.long - o.tip - 4, 'the last hole is in the tip');
  need(2 * half - o.long > 24, 'the tip reaches the lugs');
  for (let u = 2.5; u < half; u += 1) {
    const q = loop(u), f = faces(u), y = Math.abs(q.P[0] - q.N[0] * f.under), h = q.P[1] - q.N[1] * f.under;
    if (y < backR && h > D.cover[2][1]) failures.push(`the strap runs into the case back at u ${u}`);
  }
  const at = (u) => loop(u).P.map((v) => +v.toFixed(2)), summary = { half, girth: +(2 * half + 2 * D.barY - 6.3 * o.under).toFixed(0), bendUnderCover: +bend.toFixed(3), foldClear: +least.toFixed(2), barP: at(uP), bottomZ: at(half)[1], widest: +Math.max(...L.pins.map((p) => p[0])).toFixed(1), overlap: +(o.long - sP).toFixed(1), claspFromBottom: +(uPin - half).toFixed(1), holeInUse: o.inUse + 1 };
  return { o, L, half, width, longHalf, faces, loop, lift, shortLine, longLine, uP, uPin, uEnd, sP, holeS, failures, summary };
}
