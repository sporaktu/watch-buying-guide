// The strap as numbers: the loop its two pieces make on a wrist, how wide and thick it is all along, its steps, and where the
// buckle, the holes and the loop for the tail sit. Pure maths (no three.js, no canvas), so node runs it. strap.js and buckle.js
// both build from solveStrap(). The way it is laid out follows site/watch3d/watches/farer-pembroke-iii/band.js.
//
// One curve in the (y, z) plane is the middle of the plain band: u = 0 at the joint with the case at 12 o'clock, u = half under
// the wrist (y = 0), u = 2 half at the joint at 6. It leaves each joint dead straight for STRAP.straight mm at a steep angle:
// Casio calls it a "fixed-angle band", moulded stiff there [M]. The short piece (12 o'clock) ends at the buckle's bar P; the
// long piece (6 o'clock, its own length s = 2 half - u) passes under the buckle's far bar F, up over P and on along the outside
// of the short piece, through the loop.
// The steps: from the joint the band is a zigzag wall, not a slab: outside, two ribs and two grooves; inside, a ridge under each groove.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { D } from './dims.js';

export const STRAP = {
  pitch: 1, segments: 50, head: 16,   // half = straight + segments + head = 83: the loop lies on a wrist 193 mm round
  straight: 17,          // [D] the stiff part with the ribs
  heading0: -65.9 * DEG, // [D] how steeply it leaves the case
  start: [24.69, 1.48],  // [D] the middle of the band at the joint
  thick: 2.6,            // [D] the plain band
  tipThick: 2.3,         // [E]
  // [D] outside and inside of the zigzag, as [s, offset from the middle line, + away from the wrist]; sharp corners here, strap.js rounds them
  outer: [[-1.35, -0.05], [0, 1.3], [5.4, 1.3], [6.35, -0.5], [7.35, -0.5], [7.75, 0.9], [8.45, 1.3], [13.6, 1.3], [14.6, -0.55], [15.55, -0.55], [15.95, 0.9], [16.7, 1.3]],
  inner: [[-0.15, -3.05], [1.6, -1.5], [3.4, -1.35], [4.7, -3.15], [8.4, -3.25], [9.6, -2.5], [9.8, -1.4], [11.6, -1.4], [12.9, -3.15], [16.5, -3.25], [17.6, -2.5], [18.0, -1.3]],
  // [D] half the width at distance s from a joint: stepped at the ribs, then a long taper
  half: [[-1.35, 13.2], [3.0, 13.1], [6.3, 12.2], [8.4, 12.1], [12.0, 11.8], [14.6, 11.2], [16.7, 11.1], [27.8, 10.2], [38.9, 9.75], [46, 9.45], [140, 9.45]],
  dimples: [[3.0, 8.85], [11.2, 7.8]],   // [D] [s, +-x] the round dents in the ribs, laid over the drawing's front view
  dimpleR: 1.75, dimpleFloor: 1.1, dimpleDeep: 0.7,   // [D, depth E]
  panel: { from: 20.5, half: 6.3, deep: 0.3, r: 1.6, beyond: 16.9 },   // [D] the sunk panel the holes stand in; it ends this far past P [R]
  holes: 12, hole0: 25.3, holePitch: 6.7, holeW: 4.4, holeL: 2.4,     // [D] the first and the pitch; [R] count and size
  tangHole: 8,           // the hole in use, counted from 0
  tangBack: 8.8,         // [R] that hole lies this far from the buckle's bar
  tail: 24.5,            // [R] the long piece ends this far past P
  tailR: 4.2,            // [R] its corners
  frame: { out: 13.0, long: 13.5, bar: 4.2, arm: 2.9, armEnd: 1.7, t: 1.9, r: 4.4, pivotR: 0.8 },   // [R] the steel buckle: half its width, P to F, breadths, thickness
  tangW: 3.55,           // [D]
  lapGap: 0.12,          // air between the two layers
  loop: { back: 9.0, long: 12.6, t: 1.5, half: 11.35, slot: [15.9, 2.2] },   // [R, D] the resin loop: its middle back from P, its length, wall, half its width, the slot in it
};

const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
/** Reads a table of [s, value] by straight lines. */
export function table(list, s) {
  if (s <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) if (s <= list[i][0]) { const [a, x] = list[i - 1], [b, y] = list[i]; return x + (y - x) * (s - a) / (b - a); }
  return list[list.length - 1][1];
}
export const halfWidthAt = (s, o = STRAP) => table(o.half, s);

/**
 * Solve the strap. Returns
 *   half, loop(u) { y, z, ty, tz, ny, nz } (tangent towards increasing u, normal away from the wrist), at(u, off) [y, z]
 *   short { len }, long { len, u(s), lift(s), centre(s) } (centre as loop's result, its tangent towards increasing s)
 *   buckle { uP, uF, P, F, offF, tangS, tangTip }, holes [s...], keeper { u, long }, failures, summary
 */
export function solveStrap(o = STRAP) {
  const s0 = o.straight, h0 = o.heading0, p0 = [o.start[0] + s0 * Math.cos(h0), o.start[1] + s0 * Math.sin(h0)];
  const L = solveLoop({ ...o, pin0: p0 }), failures = checkLoop(L), N = o.segments, half = s0 + N * o.pitch + o.head;
  const side = (u) => {
    if (u <= s0) return { y: o.start[0] + u * Math.cos(h0), z: o.start[1] + u * Math.sin(h0), th: h0 };
    const w = u - s0;
    if (w >= N * o.pitch) { const p = L.pins[N]; return { y: p[0] - (w - N * o.pitch), z: p[1], th: -Math.PI }; }
    const k = Math.min(N - 1, Math.floor(w / o.pitch)), f = w / o.pitch - k, a = L.pins[k], b = L.pins[k + 1];
    const t = L.heading[k], tp = k ? L.heading[k - 1] : t, tn = k < N - 1 ? L.heading[k + 1] : -Math.PI, A = (tp + t) / 2, B = (t + tn) / 2;
    return { y: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, th: A + (B - A) * f };
  };
  const loop = (u) => {
    const m = u > half, q = side(m ? 2 * half - u : u), ty = Math.cos(q.th), tz = Math.sin(q.th);
    return m ? { y: -q.y, z: q.z, ty, tz: -tz, ny: tz, nz: ty } : { y: q.y, z: q.z, ty, tz, ny: -tz, nz: ty };
  };
  const at = (u, off = 0) => { const p = loop(u); return [p.y + p.ny * off, p.z + p.nz * off]; };

  const holes = Array.from({ length: o.holes }, (_, i) => o.hole0 + i * o.holePitch);
  const tangS = holes[o.tangHole], sP = tangS + o.tangBack, uP = 2 * half - sP, uF = uP + o.frame.long, sF = sP - o.frame.long, len = sP + o.tail;
  // The long piece runs on the loop until it has passed under F, climbs over the folded end round P, then lies on the short piece.
  const over = o.thick + o.lapGap + 0.15, lap = o.thick + o.lapGap;
  const lift = (s) => (s <= sF + 1 ? 0 : s <= sP ? over * smooth((s - sF - 1) / (sP - sF - 1)) : lap + (over - lap) * (1 - smooth((s - sP) / 6)));
  const centre = (s) => {
    const p = loop(2 * half - s), l = lift(s), dl = (lift(s + 0.05) - lift(s - 0.05)) / 0.1;
    let ty = -p.ty + p.ny * dl, tz = -p.tz + p.nz * dl; const n = Math.hypot(ty, tz); ty /= n; tz /= n;
    return { y: p.y + p.ny * l, z: p.z + p.nz * l, ty, tz, ny: tz, nz: -ty };
  };
  const offF = o.thick / 2 + 0.1 + o.frame.t / 2, P = at(uP), F = at(uF, offF);

  if (uF + o.frame.bar / 2 > half + o.head + 6) failures.push(`the buckle's far bar (u ${uF.toFixed(1)}) runs up the side of the wrist`);
  if (uP < half - o.head) failures.push(`the buckle's bar (u ${uP.toFixed(1)}) is not under the wrist`);
  if (holes[holes.length - 1] > len - 4) failures.push('the last hole is in the tip');
  if (o.loop.back + o.loop.long / 2 > o.tail - 4) failures.push('the tail does not show past its loop');
  if (2 * half - len < o.straight + 6) failures.push('the tail reaches the ribs');
  if (D.strapHalf > D.skirtHalf) failures.push('the strap is wider than the case it meets');
  if (Math.abs(o.half[o.half.length - 1][1] + 0.35 - (o.loop.half - o.loop.t)) > 0.3) failures.push('the loop does not fit the strap');
  if (o.frame.out - o.frame.arm < o.half[o.half.length - 1][1] + 0.2) failures.push('the strap does not fit in the buckle');
  const inner = (u) => at(u, -o.thick / 2);
  const round = Array.from({ length: Math.round(half) }, (_, i) => inner(i + 0.5)).reduce((s, p, i, a) => (i ? s + Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) : 0), 0) * 2 + 2 * D.barY;
  if (round < 175 || round > 215) failures.push(`the loop is ${round.toFixed(0)} mm round, not a wrist's`);
  return {
    L, half, loop, at, failures, short: { len: uP }, long: { len, u: (s) => 2 * half - s, lift, centre },
    buckle: { uP, uF, P, F, offF, tangS, sP, sF, tangTip: at(uF, offF + o.frame.t / 2 + 0.75) }, holes, keeper: { u: uP - o.loop.back, long: o.loop.long },
    summary: { half, round: +round.toFixed(1), widest: +(2 * Math.max(...L.pins.map(p => p[0]))).toFixed(1), bottom: +at(half)[1].toFixed(2), uP: +uP.toFixed(2), longPiece: +len.toFixed(1), largestTurnDeg: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(2) },
  };
}
