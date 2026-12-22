// The black leather strap as numbers: where its two pieces run round the wrist, how wide and thick they are, and where the frame of
// the folding clasp, its end link, the holes, keepers and stitches sit. Pure maths (no three.js), so node loads and checks it.
// leather.js (the leather) and folding-clasp.js (the steel) both build from one solveLeather(), which is how they meet.
//
// Everything lies on one closed curve in the (y, z) plane, measured by u in mm: u = 0 at the 12 o'clock spring bar, u = half at
// the bottom of the wrist, u = 2 half at the 6 o'clock bar.
//   short piece  from the 12 o'clock bar to its end uEnd, just before the bottom, where the clasp's end link holds it
//   long piece   from the 6 o'clock bar the other way, by its own s = 2 half - u. It lies on the curve, passes through the
//                engraved frame at sFrame, climbs over the end link and lies on the outside of the short piece, under both keepers
// Sources: [R] maker-gallery-2.png through its solved camera, strap-leather-black.png scaled by it, maker-front.png; [E] estimate.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { D } from './dims.js';

export const LEATHER = {
  pitch: 1, segments: 64, head: 6, pin0: [D.barY, D.barZ],
  heading0: -50 * DEG, peak: 0.22, spread: 0.2, second: 0.22, peak2: 0.62, spread2: 0.18, base: 0.4, maxTurn: 7 * DEG,
  width: 21.8, end: 20,      // [M] 22 at the lugs, less the air beside it; [R] at the clasp
  pad: 0.75, padEnd: 0.12,   // [R] how much of `top` is padding, inside the stitches: along the wrist, and near the clasp
  taper: 58,                 // [E] where it has come down to `end`
  barWrap: 1.85,             // [R] outside radius of the fold round the spring bar
  top: 2.1, under: 1.6,      // [R] the padded leather's outer face and its lining, over and under the curve...
  endTop: 1.25, endUnder: 1.15,   // [R] ...and near the clasp
  // along the curve from the bottom of the wrist, towards 6 o'clock positive, all [R] to about 0.7: each part's place in the two
  // pictures, found through the solved camera of maker-gallery-2 and by the frame's 7.8 in strap-leather-black
  frame: 4.75, frameL: 7.8,  // the engraved frame's middle and its length along the strap
  link: -4.1, linkL: 7.6,    // the end link with its two rivets, on the short piece's end; the butterfly's plate lies at 0
  end12: -4.9,               // where the short piece's leather stops
  keepers: [-14, -28.5], keeperW: 5.4, keeperT: 1.3,       // the fixed one and the free one
  tip: 34, tipL: 6,          // the long piece's point, just past the free keeper, and the length it narrows over
  holes: [-4, 2], holePitch: 7.0, holeR: 0.95, holeAt: 1.45,    // hole 0 is this far on from the frame's middle: its pin holds it there
  tipHole: 3.4,              // one more hole, this far from the point, half under the free keeper
  stitchIn: 1.95, stitch: 2.1, stitchAt: 4.6,               // from the edge; from one to the next; the first one from the bar
  gap: 0.1,
};

const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** S: everything leather.js and folding-clasp.js need. S.failures lists what is wrong with it, empty when nothing is. */
export function solveLeather(spec = {}) {
  const o = { ...LEATHER, ...spec }, L = solveLoop(o), failures = checkLoop(L).slice();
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
  /** Full width of either piece at s from its bar, before the long piece's tip. */
  const width = (s) => o.width + (o.end - o.width) * smooth(Math.max(0, s) / o.taper);
  /** A piece's outer face over its line and its lining under it, at s from its bar (in the middle of its width). */
  const faces = (s) => {
    const r = smooth((s - 1) / 7), e = smooth((s - 16) / 42);
    return { top: o.barWrap + (o.top - o.barWrap) * r + (o.endTop - o.top) * e, under: o.barWrap + (o.under - o.barWrap) * r + (o.endUnder - o.under) * e };
  };
  const uEnd = half + o.end12, sFrame = half - o.frame, long = half + o.tip;
  const at = (v) => half + v;                       // a place named from the bottom of the wrist, as u
  /** How far the long piece's line is lifted off the curve at its s: nothing up to the frame, then over the short piece. */
  const onShort = (s) => faces(2 * half - s).top + o.gap + faces(s).under;
  const lift = (s) => onShort(s) * smooth((s - (sFrame + 0.8)) / (half - o.end12 - sFrame - 0.8));
  const shortLine = (s) => loop(s);
  const longLine = (s) => {
    const q = loop(2 * half - s), l = lift(s), dl = (lift(s + 0.05) - lift(s - 0.05)) / 0.1;
    let T = [-q.T[0] + q.N[0] * dl, -q.T[1] + q.N[1] * dl]; const n = Math.hypot(...T); T = [T[0] / n, T[1] / n];
    let Nn = [T[1], -T[0]]; if (Nn[0] * q.N[0] + Nn[1] * q.N[1] < 0) Nn = [-Nn[0], -Nn[1]];
    return { P: [q.P[0] + q.N[0] * l, q.P[1] + q.N[1] * l], T, N: Nn };
  };
  /** Half width of the long piece at s: the taper, then its short rounded point. */
  const longHalf = (s) => { const w = width(s) / 2, t = (s - (long - o.tipL)) / o.tipL; return t <= 0 ? w : t >= 1 ? 0 : w * Math.pow(1 - Math.pow(t, 2.2), 0.62); };
  const holeS = []; for (let k = o.holes[0]; k <= o.holes[1]; k++) holeS.push(sFrame + o.holeAt + k * o.holePitch);
  holeS.push(long - o.tipHole);
  const keeperU = o.keepers.map(at);

  const need = (ok, text) => { if (!ok) failures.push(text); };
  need(o.width <= D.lugGap - 0.2, 'the strap is wider than the gap between the lugs');
  need(D.barY - o.barWrap >= D.bandR + 0.02, 'the strap runs into the case at the spring bar');
  need(holeS[holeS.length - 1] + o.holeR + 1 < long, 'the last hole runs out of the tip');
  need(long - (half - o.keepers[1]) - o.keeperW / 2 >= 2, 'the tip does not come out of the free keeper');
  need(uEnd < half && Math.abs(lift(sFrame - o.frameL / 2)) < 0.01, 'the long piece climbs before it is through the frame');
  need(lift(half - o.end12) >= onShort(half - o.end12) - 0.01, "the long piece runs into the short one's end");
  for (let u = 3; u < half; u += 1) {
    const q = loop(u), f = faces(u), y = Math.abs(q.P[0] - q.N[0] * f.under), h = q.P[1] - q.N[1] * f.under;
    if (y < D.backR && h > D.backZ - 0.5) failures.push(`the strap runs into the case back at u ${u}`);
  }
  const p = (u) => loop(u).P.map((v) => +v.toFixed(2));
  const summary = { half, frame: p(at(o.frame)), link: p(at(o.link)), keepers: keeperU.map(p), bottomZ: p(half)[1], long, holeS: holeS.map((v) => +v.toFixed(1)), most: +Math.max(...L.turns.map((t) => Math.abs(t) / DEG)).toFixed(2) };
  return { o, L, half, loop, at, width, longHalf, faces, lift, shortLine, longLine, uEnd, sFrame, long, holeS, keeperU, failures, summary };
}
