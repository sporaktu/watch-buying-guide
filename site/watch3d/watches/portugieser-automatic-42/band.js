// The strap as numbers: the closed loop it makes on a wrist, where each of its two pieces runs along that loop, how wide and
// thick it is at every point, and where the folding clasp, the keepers and the holes sit. Pure maths (no three.js, no canvas),
// so it loads in node. strap.js (the leather) and clasp.js (the folding clasp) both build from solveStrap(), which is how they meet.
//
// Which piece is which [P: Watch Advice's wrist pictures, SJX's back pictures]: the SHORT piece, with the two keepers, is on the
// 6 o'clock lugs; the LONG piece, with the holes, is on the 12 o'clock lugs, runs under the wrist through the clasp and comes up
// the 6 o'clock side, where its tip lies on the short piece under the keepers.
//
// The loop. One curve in the (y, z) plane, measured by u in millimetres along it: u = 0 at the 6 o'clock spring bar, u = HALF at
// the bottom of the wrist (y = 0), u = 2 * HALF at the 12 o'clock spring bar. One half is solved with the kit's chain solver at a
// 1 mm pitch (a strap is a chain of very short links); the other half is its mirror.
//
//   short piece  from the 6 o'clock bar (u = 0) to the clasp's hinge bar P (u = uP), which its end is folded round.
//   long piece   from the 12 o'clock bar the other way (its own length s = 2 * HALF - u). It lies on the loop until the far end of
//                the clasp's folded blades, rises onto them, runs level between them and the cover plate, where the clasp's pin
//                goes through one of its holes, then over P and along the outside of the short piece to its tip.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { D } from './dims.js';

export const STRAP = {
  pitch: 1,              // step of the solved curve
  segments: 66,          // 66 steps of curve, then
  head: 16,              // 16 of straight run under the wrist: HALF = 82 [E]: a wrist of 193 mm, the site's own, so the wrist view need not slide it
  heading0: -50 * DEG,   // the strap leaves the spring bar pointing down by this much [E]
  widthLug: 21.8,        // [R] 0.1 of air each side between the lugs
  widthClasp: 18,        // [R] 18.3 across at the end of the maker's front picture, still narrowing
  taperLength: 58,       // [R] the width narrows over this length from each spring bar, then runs parallel
  thickBar: 2.9,         // [E] thickness where it wraps the spring bar
  thickLug: 4.6,         // [E] padded: it swells to this by padRise and holds it to padFlat...
  thickEnd: 2.1,         // [E] ...then thins to this by padEnd
  padRise: 7,
  padFlat: 14,
  padEnd: 46,
  lenShort: 69,          // [E] short piece, spring bar to the clasp's hinge bar P
  lenLong: 124,          // [E] long piece, spring bar to tip
  barR: D.barR,
  claspLen: 24,          // [R] P to the cover's curved end, on Watch Advice's picture of the clasp at 18.3 px/mm
  coverLen: 16.8,        // [R] the cover plate: from its straight edge (nearer P) to its curved end
  coverW: 21.6,          // [R]
  bladeTop: 0.8,         // [E] the folded blades' outer face, this far outside the loop's centre line...
  bladeThick: 1.7,       // [E] ...and the two of them together this thick
  coverThick: 1.3,       // [E]
  pinAt: 17.7,           // [R] the clasp's pin, this far on from P: under the medallion's centre, where Watch Advice's picture puts a hole
  rise: 14,              // [E] the long piece climbs onto the blades over this length, in one easy curve
  lapGap: 0.2,           // [E] air between the short piece and the long piece lying on it
  holes: 7,
  holePitch: 6.0,        // [R] 110 px at 18.3 px/mm
  holeR: 0.75,           // [R]
  hole0: 2,              // [E] the hole the pin is in, counted from 0 at the one nearest the lug
  keeperFixed: 9.5,      // [R] centre of the sewn keeper, this far along the short piece back from P
  keeperLoose: 23,       // [E] centre of the sliding keeper
  keeperWidth: 4.8,      // [R] along the strap
  keeperThick: 1.2,
  tipLength: 8,          // [R] the tip narrows, straight-sided, to a blunt rounded end 9 wide over this length
};

const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** Width of either piece at distance s from its own spring bar. */
export function widthAt(s, o = STRAP) { return o.widthLug + (o.widthClasp - o.widthLug) * smooth(Math.min(1, Math.max(0, s / o.taperLength)) * 0.86 + 0.07) ; }
/** Thickness of either piece at distance s from its own spring bar. */
export function thickAt(s, o = STRAP) {
  if (s < o.padRise) return o.thickBar + (o.thickLug - o.thickBar) * smooth(s / o.padRise);
  return o.thickLug + (o.thickEnd - o.thickLug) * smooth((s - o.padFlat) / (o.padEnd - o.padFlat));
}

/**
 * Solve the strap. Returns
 *   half                  HALF, mm
 *   loop(u)               the loop's centre line: { y, z, ty, tz, ny, nz }, (ty, tz) the unit tangent towards increasing u and
 *                         (ny, nz) the unit normal pointing away from the wrist. y runs from -barY (6 o'clock) to +barY.
 *   at(u, off)            [y, z] of the point `off` mm outside the loop at u (negative: towards the wrist)
 *   short                 { u0: 0, u1: uP, width(u), thick(u) }: the short piece's centre line IS the loop
 *   long                  { s0: 0, s1: lenLong, u(s), lift(s), width(s), thick(s), centre(s) }: its centre line is the loop at
 *                         u(s) = 2 * HALF - s moved outward by lift(s); centre(s) gives that as { y, z, ty, tz, ny, nz } with the
 *                         tangent towards increasing s and the normal away from the wrist
 *   clasp                 { uP, uEnd, uStraight, P: [y, z], pinS, foldR, overP, blade: [in, out], cover: [in, out] }: the last two are
 *                         offsets off the loop, mm; the cover runs from uStraight (its straight edge) to uEnd (its curved end)
 *   holes                 s of each hole's centre on the long piece
 *   keepers               [{ u, width, fixed }] centres on the short piece
 *   failures, summary
 */
export function solveStrap(o = STRAP) {
  const L = solveLoop({ ...o, widthClasp: o.widthClasp, pin0: [D.barY, D.barZ] });
  const failures = checkLoop(L);
  const N = o.segments, half = N * o.pitch + o.head;

  // The solved half, by distance from its spring bar; headings are blended across each joint so the curve has no kinks.
  const side = (u) => {
    if (u >= N * o.pitch) { const p = L.pins[N], d = u - N * o.pitch; return { y: p[0] - d, z: p[1], th: -Math.PI }; }
    const k = Math.min(N - 1, Math.max(0, Math.floor(u / o.pitch))), f = u / o.pitch - k;
    const a = L.pins[k], b = L.pins[k + 1];
    const th1 = L.heading[k], th0 = k > 0 ? L.heading[k - 1] : th1, th2 = k < N - 1 ? L.heading[k + 1] : -Math.PI;
    const th = f < 0.5 ? (th0 + th1) / 2 + (th1 - th0) * f : th1 + (th2 - th1) * (f - 0.5);
    return { y: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, th };
  };
  const loop = (u) => {
    const far = u > half, q = side(Math.max(0, far ? 2 * half - u : u)), c = Math.cos(q.th), s = Math.sin(q.th);
    // solved on the 12 o'clock side, where the outward normal is the heading turned back a quarter turn: (-s, c)
    return far ? { y: q.y, z: q.z, ty: -c, tz: -s, ny: -s, nz: c } : { y: -q.y, z: q.z, ty: -c, tz: s, ny: s, nz: c };
  };
  const at = (u, off = 0) => { const p = loop(u); return [p.y + p.ny * off, p.z + p.nz * off]; };

  const uP = o.lenShort, uEnd = uP + o.claspLen, uStraight = uEnd - o.coverLen;
  const sOf = (u) => 2 * half - u;
  // The long piece's lift off the loop, by its own length s. Up onto the blades before their far end and level under the cover;
  // between the cover's straight edge and P it rises in one easy curve over the short piece's fold; beyond P it lies on the short piece.
  const lapAt = (s) => (thickAt(sOf(s), o) + thickAt(s, o)) / 2 + o.lapGap;
  const foldR = o.barR + o.thickEnd * 0.5;
  const overP = foldR + thickAt(sOf(uP), o) / 2 + 0.1;
  const sEnd = sOf(uEnd), sP = sOf(uP);
  const level = o.bladeTop + o.lapGap + thickAt(sEnd, o) / 2;
  const lift = (s) => {
    if (s <= sEnd - o.rise - 1) return 0;
    if (s <= sEnd - 1) return level * smooth((s - sEnd + 1 + o.rise) / o.rise);
    if (s <= sP) return level + (overP - level) * smooth(1 - (sP - s) / (uStraight - uP - 0.2));
    return lapAt(s) + (overP - lapAt(s)) * (1 - smooth((s - sP) / 12));
  };
  const centre = (s) => {
    const p = loop(sOf(s)), l = lift(s), dl = (lift(s + 0.05) - lift(s - 0.05)) / 0.1;
    let ty = -p.ty + p.ny * dl, tz = -p.tz + p.nz * dl;     // towards increasing s is towards decreasing u
    const n = Math.hypot(ty, tz); ty /= n; tz /= n;
    let ny = tz, nz = -ty; if (ny * p.ny + nz * p.nz < 0) { ny = -ny; nz = -nz; }
    return { y: p.y + p.ny * l, z: p.z + p.nz * l, ty, tz, ny, nz };
  };

  const P = at(uP, 0), pinS = sOf(uP + o.pinAt);
  const holes = Array.from({ length: o.holes }, (_, i) => pinS + (i - o.hole0) * o.holePitch);
  const keepers = [{ u: uP - o.keeperFixed, width: o.keeperWidth, fixed: true }, { u: uP - o.keeperLoose, width: o.keeperWidth, fixed: false }];
  const uTip = sOf(o.lenLong);
  const coverIn = level + thickAt(pinS, o) / 2 + 0.12;

  if (o.pinAt < overP + 2 || uP + o.pinAt > uEnd - 3) failures.push('the clasp\'s pin is not under the level part of the long piece');
  if (uEnd + 0.5 > half + o.head) failures.push(`the clasp (to u ${uEnd}) runs off the straight under the wrist (ends at ${half + o.head})`);
  if (uP - 1 < half - o.head) failures.push(`the clasp's hinge bar (u ${uP}) is not on the straight under the wrist (starts at ${half - o.head})`);
  if (uTip < 14) failures.push(`the long piece's tip reaches u ${uTip.toFixed(1)}, into the lug`);
  if (uTip > keepers[1].u - o.keeperWidth) failures.push(`the long piece's tip (u ${uTip.toFixed(1)}) does not pass the sliding keeper`);
  if (holes[0] < o.padEnd - 8) failures.push(`the first hole (s ${holes[0].toFixed(1)}) is in the padded part`);
  if (holes[holes.length - 1] > o.lenLong - o.tipLength - 3) failures.push('the last hole is in the tip');
  if (!(o.widthLug <= 2 * D.lugX - 0.1)) failures.push(`the strap (${o.widthLug}) does not fit between the lugs (${2 * D.lugX})`);
  for (let a = 0; a < overP; a += 0.1) if (Math.hypot(a, lift(sP - a)) < overP - 0.02) { failures.push('the long piece cuts into the fold at the hinge bar'); break; }
  if (o.coverW < o.widthClasp + 2) failures.push('the clasp\'s cover is not wider than the strap');

  const bottom = at(half, 0);
  const summary = {
    half, firstBar: [-D.barY, D.barZ], bottom: bottom.map(v => +v.toFixed(3)), widest: +(2 * Math.max(...L.pins.map(p => p[0]))).toFixed(2),
    hingeBar: P.map(v => +v.toFixed(3)), tipU: +uTip.toFixed(2), largestTurnDeg: +(Math.max(...L.turns.map(t => Math.abs(t))) / DEG).toFixed(2),
  };
  return {
    L, half, loop, at, failures, summary, holes, keepers,
    short: { u0: 0, u1: uP, width: (u) => widthAt(u, o), thick: (u) => thickAt(u, o) },
    long: { s0: 0, s1: o.lenLong, u: sOf, lift, centre, width: (s) => widthAt(s, o), thick: (s) => thickAt(s, o) },
    clasp: { uP, uEnd, uStraight, P, pinS, foldR, overP, blade: [o.bladeTop - o.bladeThick, o.bladeTop], cover: [coverIn, coverIn + o.coverThick] },
  };
}
