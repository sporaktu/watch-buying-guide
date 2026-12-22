// The Ludwig's cordovan strap as numbers: where it runs round the wrist, how wide and thick it is, and where its buckle, holes, loops
// and stitches sit. Pure maths (no three.js, no canvas), so node loads and checks it. strap.js (the leather) and buckle.js (the pin
// buckle) both build from one solveStrap(), which is how they meet.
//
// The strap runs on one closed curve in the (y, z) plane, measured by u in mm: u = 0 at the 12 o'clock spring bar, u = half at the
// bottom of the wrist, u = 2 half at the 6 o'clock bar.
//   short piece  from the 12 o'clock bar to the buckle's pivot bar P (u = uP), its end folded round it
//   long piece   from the 6 o'clock bar the other way, by its own s = 2 half - u. It lies on the curve until it climbs through the
//                buckle over P, and from there to its tip it lies on the outside of the short piece, under the two loops
// Sources: [R] flat, the maker's picture of this strap lying flat (its strap is the 18 mm one, 19.5 px a mm of the 2560 picture);
// [R] side, the side-on picture (55.4 px a mm at the strap's edge); [R] front, back; [P] tw_11, the buckle closed; [E] estimate.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';

const STRAP = {
  pitch: 1, segments: 58, head: 14.5,
  heading0: -36 * DEG,      // [E] it leaves along the lugs' own slope
  peak: 0.24, spread: 0.2, second: 0.25, base: 0.35, maxTurn: 6.5 * DEG,
  width: 19, end: 16.4,     // [M] at the lugs; [R] flat: it narrows to 0.865 of that
  air: 0.05, taper: 72,     // [E]
  wrapY: 2.4, wrapUp: 1.95, wrapDown: 1.38,   // [R] side: the fold reaches 2.77 past the bar (front: 2.4 at both lugs), its top 1.99 over it, its underside 1.38 below
  top: 1.4, under: 1.3,     // [R] side: 2.7 thick beside the lugs, lining included
  endTop: 1.05, endUnder: 0.95,               // [E] thinner towards the buckle
  short: 74, long: 117,     // [R] flat: 75.5 with the fold, and 117
  tip: 15.5,                // [R] flat: the long piece narrows to its rounded point over this
  stitchIn: 1.7,            // [R] flat: the row's distance from the edge
  stitch: 2.98,             // [R] flat: 58.1 px from hole to hole, the same in all four rows
  stitchAt: 1.8,            // [R] the row begins this far from the bar: side 1.9, flat 4.1 from the leather's end less the fold
  crossAt: 3.15,            // [R] flat: a row across the short piece, this far from the buckle's bar (1023 less 967 px)
  pivotR: 0.7, foldR: 1.45, // [E]
  slot: 0.87, slotBack: 1.35,  // [R] flat: the tang's slot is 1.68 wide and ends at 992 px, 1.3 behind the bar
  gap: 0.08,
  frame0: 11.2, frame1: 14.8,  // [R] flat: the buckle's front bar begins and ends this far on from P (its front edge at 687 px)
  holes: [62.8, 68.85, 74.9, 80.95, 87.0, 93.05], holeR: 0.62, inUse: 0, holeAt: 8.2,   // [R] flat: six holes 6.05 apart, by their distance from the bar; [P] worn: the first is in use, 2.5 from the front bar
  loops: [9.4, 17.6], loopW: 3.8, loopT: 1.5,    // [R] flat: the two loops' middles back from P, and their width, 3.6 and 3.75 (worn: 3.7)
};

const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

/** S: everything strap.js and buckle.js need. S.failures lists what is wrong with it, empty when nothing is. */
export function solveStrap(D, spec = {}) {
  const o = { ...STRAP, ...spec }, L = solveLoop({ ...o, pin0: [D.barY, D.barZ] }), failures = checkLoop(L).slice();
  const N = o.segments, half = N * o.pitch + o.head;
  /** Full width of either piece at s from its bar, before the tip's own shape. */
  const width = (s) => { const a = o.width - 2 * o.air; return a + (o.end - a) * smooth(Math.max(0, s) / o.taper); };
  /** Half width of the long piece at s: the taper, then the tip, a pointed arch with its point rounded off. */
  const longHalf = (s) => { const w = width(s) / 2, t = (s - (o.long - o.tip)) / o.tip; return t <= 0 ? w : t >= 1 ? 0 : w * Math.pow(1 - Math.pow(t, 2.0), 0.72); };
  /** A piece's outer face above its line and its lining below it, at s from its bar. */
  const faces = (s) => { const e = smooth((s - 14) / 45); return { top: o.top + (o.endTop - o.top) * e, under: o.under + (o.endUnder - o.under) * e }; };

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
  const uP = o.short, sP = 2 * half - uP, holeS = o.holes.slice();

  /** How far the long piece's line is lifted off the curve at its s: none, up over the buckle's bar, then on the short piece. */
  const onShort = (s) => faces(2 * half - s).top + o.gap + faces(s).under;
  const overP = o.foldR + o.gap + faces(sP).under, from = sP - o.frame0 - 2;
  const lift = (s) => (s <= from ? 0 : s <= sP ? overP * smooth((s - from) / (sP - from)) : onShort(s) + (overP - onShort(s)) * (1 - smooth((s - sP) / 7)));
  const shortLine = (s) => loop(s);
  const longLine = (s) => {
    const q = loop(2 * half - s), l = lift(s), dl = (lift(s + 0.05) - lift(s - 0.05)) / 0.1;
    let T = [-q.T[0] + q.N[0] * dl, -q.T[1] + q.N[1] * dl]; const n = Math.hypot(...T); T = [T[0] / n, T[1] / n];
    let Nn = [T[1], -T[0]]; if (Nn[0] * q.N[0] + Nn[1] * q.N[1] < 0) Nn = [-Nn[0], -Nn[1]];
    return { P: [q.P[0] + q.N[0] * l, q.P[1] + q.N[1] * l], T, N: Nn };
  };

  const need = (ok, text) => { if (!ok) failures.push(text); };
  need(width(0) <= 2 * D.lugIn - 0.1, 'the strap is wider than the gap between the lugs');
  need(D.barY - o.wrapY >= D.caseR + 0.3, 'the strap runs into the case at the spring bar');
  need(Math.abs(L.seam[0]) < 0.01, 'the loop does not close');
  // the buckle is rigid and the strap is not: under its whole length the leather may bend away from it by no more than a hair
  const at0 = loop(uP), at1 = loop(uP + o.frame1), bend = Math.abs((at1.P[0] - at0.P[0]) * at0.N[0] + (at1.P[1] - at0.P[1]) * at0.N[1]);
  need(bend < 0.2, `the strap bends ${bend.toFixed(2)} mm away under the buckle`);
  need(Math.abs(holeS[o.inUse] - (sP - o.holeAt)) < 0.4, `the hole in use is ${(holeS[o.inUse] - sP + o.holeAt).toFixed(2)} mm from the tang`);
  need(sP + o.loops[1] + o.loopW <= o.long, 'the long piece does not reach through both loops');
  need(holeS[holeS.length - 1] <= o.long - o.tip + 1, 'the last hole is in the tip');
  for (let u = 3; u < half; u += 1) {
    const q = loop(u), f = faces(u), y = Math.abs(q.P[0] - q.N[0] * f.under), h = q.P[1] - q.N[1] * f.under;
    if (y < D.backR && h > D.backZ) failures.push(`the strap runs into the case back at u ${u}`);
  }
  const at = (u) => loop(u).P.map((v) => +v.toFixed(2)), summary = { half, bendUnderBuckle: +bend.toFixed(3), buckleAt: at(uP), bottomZ: at(half)[1], widest: +Math.max(...L.pins.map((p) => p[0])).toFixed(1), overlap: +(o.long - sP).toFixed(1), holeInUse: o.inUse + 1 };
  return { o, L, half, width, longHalf, faces, loop, lift, shortLine, longLine, uP, sP, holeS, failures, summary };
}
