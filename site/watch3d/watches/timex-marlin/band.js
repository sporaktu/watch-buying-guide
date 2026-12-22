// The Marlin's black strap as numbers: where it runs round the wrist, how wide and thick it is, and where its buckle, holes, loops and
// stitches sit. Pure maths (no three.js, no canvas), so node loads and checks it. strap.js (the leather) and buckle.js (the pin buckle)
// both build from one solveStrap(), which is how they meet.
//
// Everything lies on one closed curve in the (y, z) plane, measured by u in mm: u = 0 at the 12 o'clock spring bar, u = half at the bottom of
// the wrist, u = 2 half at the 6 o'clock bar.
//   short piece  from the 12 o'clock bar to the buckle's pivot bar P (u = uP), its end folded round it
//   long piece   from the 6 o'clock bar the other way, by its own s = 2 half - u. It lies on the curve until it climbs through the buckle over P,
//                and from there to its tip it lies on the outside of the short piece, under the two loops
// Sources: [R] flat, slenderwrist-12 (this strap buckled, seen from straight above, 23.1 px a mm of the enlarged crop); [R] lying, slenderwrist-6
// (laid open); [R] macro, the maker's PFB_0004; [R] back, hewore-2 (12.1 px a mm); [R] front, side as in dims.js; [E] estimate.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';

const STRAP = {
  pitch: 1, segments: 66, head: 17,          // half the loop is 83: it closes on the seventh hole round a 193 mm wrist (the maker: 150 to 205)
  heading0: -34 * DEG,      // [R] side: it leaves along the lugs' own slope
  peak: 0.24, spread: 0.2, second: 0.25, base: 0.35, maxTurn: 6.5 * DEG,
  width: 18, end: 16.4,     // [M] at the lugs; [R] flat: 0.91 of that beside the buckle
  air: 0.04, taper: 70,
  wrapY: 2.95, wrapUp: 1.62, wrapDown: 1.45,  // [R] front: the fold's end lies 16.4 from the middle, 3 past the bar
  top: 1.65, under: 1.35,   // [R] macro, tt2: a thick, padded strap, 3 mm beside the lugs
  endTop: 1.15, endUnder: 0.95,               // [E] thinner towards the buckle
  short: 77, long: 113.5,   // [E] the short piece; [R] flat: 18 of leather past the last hole
  tip: 13,                  // [R] flat: the long piece narrows to its rounded point over this
  stitchIn: 1.75,           // [R] back, macro: the row's distance from the edge
  stitch: 3.0,              // [R] back: from hole to hole on the lining side
  stitchAt: 4.4,            // [E] the row begins this far from the bar
  crossAt: 5.0,             // [R] hewore-3: a row across the short piece, between the buckle and the first loop
  turned: 9.2,              // [R] back: the outer leather is folded round the bar and comes this far back along the inside
  pivotR: 0.75, foldR: 1.6, // [E]
  slot: 0.95, slotBack: 1.6,    // [E] the tang's slot in the fold
  gap: 0.08,
  frame0: 12.2, frame1: 17.9,   // [R] flat: the buckle's front bar begins this far on from P and ends there in its middle (15 at its corners)
  holes: [37.1, 44.3, 51.5, 58.7, 65.9, 73.1, 80.3, 87.5, 94.7], holeR: 0.85, inUse: 6, holeAt: 8.7,     // [R] lying: the first 37 from the bar, then every 7.2, seven in sight before the picture ends; [E] the last two
  loops: [8.7, 19.6], loopW: 5.2, loopT: 1.35,   // [R] flat: the two loops' middles back from P, and their width
  release: 3.4,             // [R] ablogtowatch-2022-5: the small steel knob of the quick-release bar on the inside, this far from the bar along the strap
};

const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

/** S: everything strap.js and buckle.js need. S.failures lists what is wrong with it, empty when nothing is. */
export function solveStrap(D, spec = {}) {
  const o = { ...STRAP, ...spec }, L = solveLoop({ ...o, pin0: [D.barY, D.barZ] }), failures = checkLoop(L).slice();
  const N = o.segments, half = N * o.pitch + o.head;
  /** Full width of either piece at s from its bar, before the tip's own shape. */
  const width = (s) => { const a = o.width - 2 * o.air; return a + (o.end - a) * smooth(Math.max(0, s) / o.taper); };
  /** Half width of the long piece at s: the taper, then the tip. */
  const longHalf = (s) => { const w = width(s) / 2, t = (s - (o.long - o.tip)) / o.tip; return t <= 0 ? w : t >= 1 ? 0 : w * (1 - t ** 2.1) ** 0.62; };
  /** A piece's outer face above its line and its lining below it, at s from its bar. */
  const faces = (s) => { const e = smooth((s - 14) / 48); return { top: o.top + (o.endTop - o.top) * e, under: o.under + (o.endUnder - o.under) * e }; };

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
  need(width(0) <= 2 * D.lugIn - 0.05, 'the strap is wider than the gap between the lugs');
  // the fold round the spring bar is half an ellipse: it must clear the case at every height it reaches
  const c0 = Math.cos(dir[0]), s0 = Math.sin(dir[0]);
  let least = 9; for (let w = 0; w <= 180; w += 5) { const h = Math.cos(w * DEG), a = Math.sin(w * DEG) * o.wrapY, b = h * (h > 0 ? o.wrapUp : o.wrapDown), y = D.barY - a * c0 - b * s0, z = D.barZ - a * s0 + b * c0; if (z > D.footZ && z < D.girdleZ) least = Math.min(least, y - D.bodyR(z)); }
  need(least >= 0.15, `the strap's fold is ${least.toFixed(2)} from the case`);
  need(Math.abs(L.seam[0]) < 0.01, 'the loop does not close');
  // the buckle is rigid and the strap is not: under its whole length the leather may bend away from it by no more than a hair
  const at0 = loop(uP), at1 = loop(uP + o.frame1), bend = Math.abs((at1.P[0] - at0.P[0]) * at0.N[0] + (at1.P[1] - at0.P[1]) * at0.N[1]);
  need(bend < 0.25, `the strap bends ${bend.toFixed(2)} mm away under the buckle`);
  need(Math.abs(holeS[o.inUse] - (sP - o.holeAt)) < 0.4, `the hole in use is ${(holeS[o.inUse] - sP + o.holeAt).toFixed(2)} mm from the tang`);
  need(sP + o.loops[1] + o.loopW / 2 <= o.long - 1, 'the long piece does not reach through both loops');
  need(holeS[holeS.length - 1] <= o.long - o.tip + 1, 'the last hole is in the tip');
  for (let u = 3; u < half; u += 1) {
    const q = loop(u), f = faces(u), y = Math.abs(q.P[0] - q.N[0] * f.under), h = q.P[1] - q.N[1] * f.under;
    if (y < D.backR && h > D.backZ) failures.push(`the strap runs into the case back at u ${u}`);
  }
  const at = (u) => loop(u).P.map((v) => +v.toFixed(2)), summary = { half, girth: +(2 * half + 2 * D.barY - 6.3 * o.under).toFixed(0), bendUnderBuckle: +bend.toFixed(3), foldClear: +least.toFixed(2), buckleAt: at(uP), bottomZ: at(half)[1], widest: +Math.max(...L.pins.map((p) => p[0])).toFixed(1), overlap: +(o.long - sP).toFixed(1), holeInUse: o.inUse + 1 };
  return { o, L, half, width, longHalf, faces, loop, lift, shortLine, longLine, uP, sP, holeS, failures, summary };
}
