// The Reverso's strap as numbers: where it runs round the wrist, how wide and thick it is, and where its buckle, holes, loops and stitches
// sit. Pure maths (no three.js, no canvas), so node loads and checks it. strap.js (the leather) and buckle.js (the pin buckle and the
// folding one) build from one solveStrap(), which is how they meet. (The solver is the Calatrava's; every figure is this strap's own.)
//
// The strap runs on one closed curve in the (y, z) plane, measured by u in mm: u = 0 at the 12 o'clock bar, u = half at the bottom of the
// wrist, u = 2 half at the 6 o'clock bar.
//   short piece  from the 12 o'clock bar to the buckle's pivot bar P (u = uP), its end folded round it
//   long piece   from the 6 o'clock bar the other way, by its own s = 2 half - u. It lies on the curve until it climbs through the
//                buckle over P, and from there to its tip it lies on the outside of the short piece, under the two loops
// The maker sells two lengths: 65 and 110 mm with the hand-wound watches, 75 and 120 with the quartz one and as spare straps. Both close
// on the same curve, each in the hole that lies there: a wrist of about 165 mm, as the straps are made for.
// Sources: [M] the maker's pages; [R] its flat strap pictures (4.53 px a mm on the sheet, 120 mm from tip to end) and the watch's side
// picture (scales in dims.js); [E] estimate.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';

/** The two lengths sold: the pieces, the holes by their distance from the bar at 6, the hole in use. */
export const LENGTHS = {
  manual: { short: 65, long: 110, holes: [44.8, 51.4, 58.1, 64.8, 71.4], inUse: 4 },   // [M] lengths; [R] holes 38.6 to 65.2 from the tip, 6.65 apart
  quartz: { short: 75, long: 120, holes: [54.8, 61.4, 68.1, 74.8, 81.4], inUse: 1 },
};

const STRAP = {
  pitch: 1, segments: 60, head: 12,   // half the loop is 72
  heading0: -36 * DEG,      // [R] side: it leaves the lugs 33 to 38 degrees down
  peak: 0.22, spread: 0.2, second: 0.25, base: 0.35, maxTurn: 7.5 * DEG,
  width: 15, end: 14,       // [M] at the lugs and at the buckle
  air: 0.05, taper: 60,     // [E]
  wrapY: 1.1, wrapUp: 1.35, wrapDown: 1.2,    // [E] the fold round the bar
  top: 1.6, under: 1.4,     // [R] side: 3.0 thick beside the lugs, padded, lining included
  endTop: 1.0, endUnder: 0.9,                 // [E] thinner towards the buckle
  tip: 13,                  // [R] strap flats: a pointed arch
  stitchIn: 1.35,           // [R] strap flats
  stitch: 2.9,              // [R] side picture: from hole to hole
  stitchAt: 3.0, crossAt: 5.4,                // [E]; [R] flat: the row of stitches across the short piece, from its folded end
  pivotR: 0.6, foldR: 1.25, // [E]
  slot: 0.8, slotBack: 1.3, // [E]
  gap: 0.08,
  frame0: 8.35, frame1: 10.75,   // [E] the pin buckle's front bar begins and ends this far on from P (buckle.js)
  holeR: 0.65, holeAt: 7.55,   // [R] hole; [E] from P to the hole in use
  loops: [11.6, 17.9], loopW: 5.5, loopT: 1.2,    // [R] strap flats: two loops 5.5 wide, close together; their places [E]
};

const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

/** S: everything strap.js and buckle.js need. S.failures lists what is wrong with it, empty when nothing is. */
export function solveStrap(D, length = 'manual', spec = {}) {
  const o = { ...STRAP, ...LENGTHS[length], ...spec }, L = solveLoop({ ...o, pin0: [D.barY, D.barZ] }), failures = checkLoop(L).slice();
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
  need(width(0) <= 2 * D.slotX - 0.1, 'the strap is wider than its slot');
  need(D.barY - o.wrapY >= D.slotY + 0.05, 'the strap runs into the slot\'s inner wall');
  need(Math.abs(L.seam[0]) < 0.01, 'the loop does not close');
  // the buckle is rigid and the strap is not: under its whole length the leather may bend away from it by no more than a hair
  const at0 = loop(uP), at1 = loop(uP + o.frame1), bend = Math.abs((at1.P[0] - at0.P[0]) * at0.N[0] + (at1.P[1] - at0.P[1]) * at0.N[1]);
  need(bend < 0.2, `the strap bends ${bend.toFixed(2)} mm away under the buckle`);
  need(Math.abs(holeS[o.inUse] - (sP - o.holeAt)) < 0.4, `the hole in use is ${(holeS[o.inUse] - sP + o.holeAt).toFixed(2)} mm from the tang`);
  need(sP + o.loops[1] + o.loopW <= o.long, 'the long piece does not reach through both loops');
  need(holeS[holeS.length - 1] <= o.long - o.tip + 1, 'the last hole is in the tip');
  for (let u = 3; u < half; u += 1) {
    const q = loop(u), f = faces(u), y = Math.abs(q.P[0] - q.N[0] * f.under), h = q.P[1] - q.N[1] * f.under;
    if (y < D.slotY && h > D.under) failures.push(`the strap runs into the carriage at u ${u}`);
  }
  const at = (u) => loop(u).P.map((v) => +v.toFixed(2)), summary = { half, bendUnderBuckle: +bend.toFixed(3), buckleAt: at(uP), bottomZ: at(half)[1], widest: +Math.max(...L.pins.map((p) => p[0])).toFixed(1), overlap: +(o.long - sP).toFixed(1), holeInUse: o.inUse + 1 };
  return { o, L, half, width, longHalf, faces, loop, lift, shortLine, longLine, uP, sP, holeS, failures, summary };
}
