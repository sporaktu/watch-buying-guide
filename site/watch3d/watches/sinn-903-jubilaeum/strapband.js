// The light brown shell cordovan strap in the box, as numbers: where it runs, how wide and thick it is, and where its
// buckle, holes and keepers sit. Pure maths (no three.js, no canvas), so it loads in node and is checked there. strap.js
// (the leather) and buckle.js (the pin buckle) both build from solveStrap(), which is how they meet.
//
// The strap runs on one closed curve in the (y, z) plane, measured by u in millimetres: u = 0 at the 12 o'clock spring
// bar, u = half at the bottom of the wrist, u = 2 half at the 6 o'clock bar.
//   short piece  from the 12 o'clock bar to the buckle's pivot bar P (u = short), its end folded round it
//   long piece   from the 6 o'clock bar the other way, measured by its own s = 2 half - u. It lies on the curve until the
//                buckle's front plate, which rests on it, climbs through the frame over P, and from there to its tip lies on
//                the outside of the short piece, under the two keepers
// Only the box pictures show it, so its lengths and thicknesses are estimates; its make-up is what those pictures show.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { D } from './dims.js';

export const STRAP = {
  pitch: 1, segments: 57, head: 15,     // 57 steps of curve and 15 straight under the wrist: half = 72
  heading0: -50 * DEG,
  peak: 0.22, spread: 0.2, second: 0.25, base: 0.35, maxTurn: 6 * DEG,
  widthLug: 21.8,      // [M] 22 between the lugs, 0.1 of air each side
  widthEnd: 20,        // [E] at the buckle: the box picture shows it a little narrower there
  taper: 58,           // [E] spent over this length from the bar
  barWrap: 1.75,       // [E] outside radius of the fold round a spring bar: it clears the flank by 0.1
  marginTop: 1.15,     // [E] the stitched margin's outer face, above the curve...
  under: 1.1,          // [E] ...and the lining's, below it
  endTop: 0.9, endUnder: 0.9,           // [E] the same at the buckle
  pad: 1.1,            // [E] how far the padding swells above the margin...
  padIn: 15, padFlat: 26, padOut: 54,    // [E] ...reached here, held to here, gone here
  padMargin: 2.9, padShoulder: 3.4,     // [R] the flat margin, and the shoulder up to the padding
  short: 68, long: 115,                 // [E]
  tip: 17,             // [R] the long piece narrows to a rounded point over this length
  stitchIn: 2.2,       // [R] the thread's line, in from the edge
  stitch: 3.0,         // [R] about 17 stitches to the padded part
  tackAt: 5.2,         // [R] the first stitch, a double one, this far from the bar
  shortStitchEnd: 8.5, // [R] and the last, this far short of P
  pivotR: 0.75, foldR: 1.55,            // [E] the buckle's bar, and the leather's outside radius round it
  slot: 1.6, slotBack: 3.6,             // [R] half width of the tang's slot, and how far it is cut back from P
  gap: 0.08,           // [E] air between the pieces where one lies on the other
  plate0: 8.0, plate1: 14.6,            // [R] the buckle's front plate, this far on from P
  holes: 7, holePitch: 6.5, holeR: 0.85, holeAt: 2.4,   // [E] the tang's hole is this far on from P; three more each way
  keepers: [10.5, 20.5], keeperW: 5.4, keeperT: 1.25,   // [R] two keepers the same width, side by side
};

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

/** Width of either piece at a distance s from its spring bar, before the tip's own shape. */
export const strapWidth = (s, o = STRAP) => o.widthLug + (o.widthEnd - o.widthLug) * smooth(Math.max(0, s) / o.taper) ;

/** Height of a piece's outer face above the curve on its margin, of the padding on top of that, and of its lining below. */
export function strapFaces(s, o = STRAP) {
  const t = Math.max(0, s), r = smooth(t / 7), e = smooth((t - 14) / 40);
  const top = o.barWrap + (o.marginTop - o.barWrap) * r + (o.endTop - o.marginTop) * e;
  const under = o.barWrap + (o.under - o.barWrap) * r + (o.endUnder - o.under) * e;
  const pad = o.pad * smooth(t / o.padIn) * (1 - smooth((t - o.padFlat) / (o.padOut - o.padFlat)));
  return { top, under, pad };
}

/** Half width of the long piece at s: the taper, then the tip, a pointed arch with its point rounded off. */
export function longHalf(s, o = STRAP) {
  const w = strapWidth(s, o) / 2, t = (s - (o.long - o.tip)) / o.tip;
  return t <= 0 ? w : t >= 1 ? 0 : w * Math.pow(1 - Math.pow(t, 1.9), 0.72);
}

export function solveStrap(o = STRAP) {
  const L = solveLoop({ ...o, pin0: [D.barY, D.barZ] }), failures = checkLoop(L);
  const N = o.segments, half = N * o.pitch + o.head;
  const dir = L.pins.map((_, k) => ((k === 0 ? L.heading[0] : L.heading[k - 1]) + (k === N ? L.headHeading : L.heading[k])) / 2);
  const side = (u) => {
    if (u >= N * o.pitch) return { P: [L.pins[N][0] - (u - N * o.pitch), L.pins[N][1]], th: -Math.PI };
    const k = Math.min(N - 1, Math.floor(Math.max(0, u) / o.pitch)), f = Math.max(0, u) / o.pitch - k, a = L.pins[k], b = L.pins[k + 1];
    return { P: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], th: dir[k] + (dir[k + 1] - dir[k]) * f };
  };
  /** The curve at u: the point, the unit tangent towards larger u and the unit normal away from the wrist, in (y, z). */
  const loop = (u) => {
    const m = u > half, q = side(m ? 2 * half - u : u), c = Math.cos(q.th), s = Math.sin(q.th);
    return m ? { P: [-q.P[0], q.P[1]], T: [c, -s], N: [s, c] } : { P: q.P, T: [c, s], N: [-s, c] };
  };
  const uP = o.short, sP = 2 * half - uP;

  /** How far the long piece's own line is lifted off the curve at its s. */
  const onShort = (s) => { const f = strapFaces(2 * half - s, o), g = strapFaces(s, o); return f.top + f.pad + o.gap + g.under; };
  const overP = o.foldR + o.gap + strapFaces(sP, o).under;
  const from = sP - o.plate0 + 0.6;
  const lift = (s) => {
    if (s <= from) return 0;
    if (s <= sP) return overP * smooth((s - from) / (sP - from));
    return onShort(s) + (overP - onShort(s)) * (1 - smooth((s - sP) / 7));
  };
  const shortLine = (s) => loop(s);
  const longLine = (s) => {
    const q = loop(2 * half - s), l = lift(s), dl = (lift(s + 0.05) - lift(s - 0.05)) / 0.1;
    let T = [-q.T[0] + q.N[0] * dl, -q.T[1] + q.N[1] * dl]; const n = Math.hypot(...T); T = [T[0] / n, T[1] / n];
    return { P: [q.P[0] + q.N[0] * l, q.P[1] + q.N[1] * l], T, N: [T[1], -T[0]].map((v, i) => v * (([T[1], -T[0]][0] * q.N[0] + [T[1], -T[0]][1] * q.N[1]) < 0 ? -1 : 1)) };
  };
  const holeS = Array.from({ length: o.holes }, (_, k) => sP - o.holeAt + (k - (o.holes - 1) / 2) * o.holePitch);

  // checks
  if (strapWidth(0, o) > D.lugGap - 0.1) failures.push('the strap is wider than the gap between the lugs');
  if (D.barY - o.barWrap < D.bandR) failures.push('the strap touches the case at the spring bar');
  if (Math.abs(L.seam[0]) > 0.01) failures.push('the loop does not close');
  if (uP + o.plate1 > half + o.head) failures.push('the buckle runs off the straight under the wrist');
  if (sP + 25 > o.long) failures.push('the long piece does not reach through both keepers');
  if (holeS[o.holes - 1] > o.long - o.tip + 2) failures.push('the last hole is in the tip');
  for (let u = 3; u < half; u += 1) {
    const q = loop(u), f = strapFaces(u, o), y = Math.abs(q.P[0] - q.N[0] * f.under), z = q.P[1] - q.N[1] * f.under;
    if (y < D.backR && z > D.backZ) failures.push(`the strap runs into the case back at u ${u}`);
  }
  const p = loop(half);
  const summary = { failures, half, buckleAt: { y: +loop(uP).P[0].toFixed(2), z: +loop(uP).P[1].toFixed(2) }, bottomZ: +p.P[1].toFixed(2), overlap: o.long - sP, holeS: holeS.map(v => +v.toFixed(1)) };
  return { o, L, half, loop, lift, shortLine, longLine, uP, sP, holeS, failures, summary };
}
