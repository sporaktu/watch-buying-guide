// The Calatrava's alligator strap as numbers: where it runs round the wrist, how wide and thick it is, and where its buckle, holes, loops
// and stitches sit. Pure maths (no three.js, no canvas), so node loads and checks it. strap.js (the leather) and buckle.js (the pin
// buckle) both build from one solveStrap(), which is how they meet. (The solver is the Ludwig's; every figure is this strap's own.)
//
// The strap runs on one closed curve in the (y, z) plane, measured by u in mm: u = 0 at the 12 o'clock spring bar, u = half at the
// bottom of the wrist, u = 2 half at the 6 o'clock bar.
//   short piece  from the 12 o'clock bar to the buckle's pivot bar P (u = uP), its end folded round it
//   long piece   from the 6 o'clock bar the other way, by its own s = 2 half - u. It lies on the curve until it climbs through the
//                buckle over P, and from there to its tip it lies on the outside of the short piece, under the two loops
// Sources: [R] the maker's pictures (front, back, side: scales in dims.js) and SJX's; [E] estimate. The maker states no strap length.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';

const STRAP = {
  pitch: 1, segments: 66, head: 15,   // half the loop is 81: it closes on a wrist of 193 mm, the page's own
  heading0: -30 * DEG,      // [R] side: it leaves the lugs 27 degrees down
  peak: 0.24, spread: 0.2, second: 0.25, base: 0.35, maxTurn: 6.5 * DEG,
  width: 21, end: 17,       // [M] at the lugs; [R] SJX's picture from above: 19.7 at 28 mm, so about 17 at the buckle [E]
  air: 0.05, taper: 75,     // [E]
  wrapY: 1.55, wrapUp: 1.7, wrapDown: 1.5,    // [R] back: the fold ends 0.3 short of the case
  top: 1.7, under: 1.35,    // [R] side: about 3 thick beside the lugs, padded, lining included
  endTop: 1.05, endUnder: 0.95,               // [E] thinner towards the buckle
  short: 74, long: 117,     // [E]
  tip: 14,                  // [R] the maker's buckle picture: a rounded point
  stitchIn: 1.7,            // [R] back: 1.6 to 1.9 from the edge
  stitch: 3.3,              // [R] back strap picture: about 3.3 from hole to hole
  stitchAt: 3.4,            // [R] back strap picture
  crossAt: 3.15,            // [E]
  pivotR: 0.7, foldR: 1.45, // [E]
  slot: 0.87, slotBack: 1.35,  // [E]
  gap: 0.08,
  frame0: 11.3, frame1: 16.2,  // [R] the buckle's front bar begins and ends this far on from P (buckle.js)
  holes: [61.8, 67.8, 73.8, 79.8, 85.8, 91.8], holeR: 0.75, inUse: 3, holeAt: 8.2,   // [E]
  loops: [9.4, 17.6], loopW: 4.2, loopT: 1.5,    // [E]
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
    if (y < D.backGlassR && h > D.backGlassZ) failures.push(`the strap runs into the case back at u ${u}`);
  }
  const at = (u) => loop(u).P.map((v) => +v.toFixed(2)), summary = { half, bendUnderBuckle: +bend.toFixed(3), buckleAt: at(uP), bottomZ: at(half)[1], widest: +Math.max(...L.pins.map((p) => p[0])).toFixed(1), overlap: +(o.long - sP).toFixed(1), holeInUse: o.inUse + 1 };
  return { o, L, half, width, longHalf, faces, loop, lift, shortLine, longLine, uP, sP, holeS, failures, summary };
}
