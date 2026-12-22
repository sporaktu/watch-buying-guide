// The strap as numbers: where it runs round the wrist, how wide and thick it is, and where its buckle, holes, loops and stitches sit.
// Pure maths (no three.js, no canvas), so node loads and checks it. strap.js (the leather) and buckle.js (the pin buckle) both build from
// one solveStrap(), which is how they meet. It is The Strap Tailor's black Epsom calf, the size the shop calls Standard.
//
// The strap runs on one closed curve in the (y, z) plane, measured by u in mm: u = 0 at the 12 o'clock spring bar, u = half at the bottom
// of the wrist, u = 2 half at the 6 o'clock bar.
//   short piece  from the 12 o'clock bar to the buckle's pivot bar P (u = uP), its end folded round it. It carries the two loops
//   long piece   from the 6 o'clock bar the other way, by its own s = 2 half - u. It lies on the curve until it climbs through the buckle
//                over P, and from there to its tip it lies on the outside of the short piece, under the two loops
// Sources: [R] four-watch picture (Worn & Wound, Gen3; the straps lie flat, 10.2 px a mm) and the maker's fronts; [P] press; [E] estimate.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { D } from './dims.js';

export const STRAP = {
  pitch: 1, segments: 65, head: 15.35,   // half the loop is 80.35: with the pin in the eighth hole it is worn on a wrist of about 190
  heading0: -36 * DEG,      // [R] how it leaves the lugs on Worn & Wound's side picture
  width: 20, end: 16.3,     // [P] 20 to 16; the leather itself measures 16.3
  air: 0.12,                // [R] each side between the lugs
  taper: 62,                // [R]
  barWrap: 1.7,             // [R] outside radius of the fold round a spring bar
  top: 1.35, under: 1.15,   // [R] the leather's faces above and below the curve: 2.5 thick...
  endTop: 1.0, endUnder: 0.95,   // [E] ...and at the buckle, 1.95
  short: 68, long: 122,     // [R]
  tip: 11,                  // [R] the long piece narrows to a point over this, its sides bowed
  stitchIn: 2.5,            // [R] the row's distance from the edge
  stitch: 2.9,              // [R] from one hole to the next, black thread
  stitchAt: 7.2,            // [R] the row starts here, with a bar of thread laid across it
  pivotR: 0.7, foldR: 1.6,  // [E] the buckle's bar, and the leather's outside round it
  slot: 1.1, slotBack: 3.2, // [E] half width of the tang's slot, and how far it is cut back from P
  gap: 0.08,
  frame0: 10.3, frame1: 12.5,    // [R] the buckle's front bar runs this far on from P, along the strap
  holes: 9, hole0: 48.2, holePitch: 6.0, holeR: 0.72, used: 7,   // [R] all but which one is used, counted from 0 at the lug
  loops: [8.8, 16.9], loopW: [4.2, 4.6], loopT: 1.15,            // [R] the fixed loop's middle and the free one's, back from P, and their widths
};

const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

/** Everything strap.js and buckle.js need. failures lists what is wrong with it, empty when nothing is. */
export function solveStrap(spec = {}) {
  const o = { ...STRAP, ...spec }, L = solveLoop({ ...o, pin0: [D.barY, D.barZ] }), failures = checkLoop(L).slice();
  const N = o.segments, half = N * o.pitch + o.head;

  /** Full width of either piece at s from its bar, before the tip's own shape. */
  const width = (s) => { const a = o.width - 2 * o.air; return a + (o.end - a) * smooth(Math.max(0, s) / o.taper); };
  /** Half width of the long piece at s: the taper, then the tip, two bowed sides that meet in a slightly blunted point. */
  const longHalf = (s) => { const w = width(s) / 2, t = (s - (o.long - o.tip)) / o.tip; return t <= 0 ? w : t >= 1 ? 0 : w * Math.pow(1 - Math.pow(t, 1.7), 0.8); };
  /** A piece's outer face above its line and its lining below it, at s from its bar. */
  const faces = (s) => {
    const r = smooth(s / 6), e = smooth((s - 14) / 40);
    return { top: o.barWrap + (o.top - o.barWrap) * r + (o.endTop - o.top) * e, under: o.barWrap + (o.under - o.barWrap) * r + (o.endUnder - o.under) * e };
  };

  // the closed curve: a point, the unit tangent towards larger u and the unit normal away from the wrist, all (y, z)
  const dir = L.pins.map((_, k) => ((k === 0 ? L.heading[0] : L.heading[k - 1]) + (k === N ? L.headHeading : L.heading[k])) / 2);
  const side = (u) => {
    if (u >= N * o.pitch) return { P: [L.pins[N][0] - (u - N * o.pitch), L.pins[N][1]], th: -Math.PI };
    const k = Math.min(N - 1, Math.floor(Math.max(0, u) / o.pitch)), f = Math.max(0, u) / o.pitch - k, a = L.pins[k], b = L.pins[k + 1];
    return { P: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], th: dir[k] + (dir[k + 1] - dir[k]) * f };
  };
  const loop = (u) => {
    const m = u > half, q = side(m ? 2 * half - u : u), c = Math.cos(q.th), s = Math.sin(q.th);
    return m ? { P: [-q.P[0], q.P[1]], T: [c, -s], N: [s, c] } : { P: q.P, T: [c, s], N: [-s, c] };
  };
  const uP = o.short, sP = 2 * half - uP;

  /** How far the long piece's line is lifted off the curve at its s: none, up over the buckle's bar, then on the short piece. */
  const onShort = (s) => faces(2 * half - s).top + o.gap + faces(s).under;
  const overP = o.foldR + o.gap + faces(sP).under, from = sP - o.frame0 + 1;
  const lift = (s) => (s <= from ? 0 : s <= sP ? overP * smooth((s - from) / (sP - from)) : onShort(s) + (overP - onShort(s)) * (1 - smooth((s - sP) / 7)));
  const shortLine = (s) => loop(s);
  const longLine = (s) => {
    const q = loop(2 * half - s), l = lift(s), dl = (lift(s + 0.05) - lift(s - 0.05)) / 0.1;
    let T = [-q.T[0] + q.N[0] * dl, -q.T[1] + q.N[1] * dl]; const n = Math.hypot(...T); T = [T[0] / n, T[1] / n];
    let Nn = [T[1], -T[0]]; if (Nn[0] * q.N[0] + Nn[1] * q.N[1] < 0) Nn = [-Nn[0], -Nn[1]];
    return { P: [q.P[0] + q.N[0] * l, q.P[1] + q.N[1] * l], T, N: Nn };
  };
  const holeS = Array.from({ length: o.holes }, (_, k) => o.hole0 + k * o.holePitch), holeAt = sP - holeS[o.used];

  const need = (ok, text) => { if (!ok) failures.push(text); };
  need(width(0) <= 2 * D.lugX - 0.2, 'the strap is wider than the gap between the lugs');
  need(D.barY - o.barWrap >= D.bandR - 0.35, 'the strap runs into the case at the spring bar');
  need(Math.abs(L.seam[0]) < 0.01, 'the loop does not close');
  need(uP + o.frame1 <= half + o.head + 6, 'the buckle runs off the straight under the wrist');
  need(holeAt > 1.6 && holeAt < 3.4, `the hole in use lies ${holeAt.toFixed(2)} from the buckle's bar, not where the tang comes through`);
  need(sP + o.loops[1] + o.loopW[1] <= o.long, 'the long piece does not reach through both loops');
  need(holeS[o.holes - 1] <= o.long - o.tip - 2, 'the last hole is in the tip');
  for (let u = 3; u < half; u += 1) {
    const q = loop(u), f = faces(u), y = Math.abs(q.P[0] - q.N[0] * f.under), h = q.P[1] - q.N[1] * f.under;
    if (y < D.backR && h > D.backZ) failures.push(`the strap runs into the case back at u ${u}`);
  }
  const at = (u) => loop(u).P.map((v) => +v.toFixed(2));
  const summary = { half, buckleAt: at(uP), bottomZ: at(half)[1], widest: +(2 * Math.max(...L.pins.map((p) => p[0]))).toFixed(1), overlap: +(o.long - sP).toFixed(1), holeAt: +holeAt.toFixed(2), largestTurnDeg: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(1) };
  return { o, L, half, width, longHalf, faces, loop, lift, shortLine, longLine, uP, sP, holeS, holeAt, failures, summary };
}
