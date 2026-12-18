// The strap as numbers: the closed loop it makes on a wrist, where each of its two pieces runs along that loop, how
// wide and thick it is at every point, and where the buckle, the keepers and the holes sit. Pure maths (no three.js,
// no canvas), so it loads in node. strap.js (the leather) and buckle.js (the pin buckle) both build from solveStrap(),
// which is how they meet.
//
// The loop. One curve in the (y, z) plane, measured by u in millimetres along it: u = 0 at the 12 o'clock spring bar,
// u = HALF at the bottom of the wrist (y = 0), u = 2 * HALF at the 6 o'clock spring bar. The 12 o'clock half is solved
// with the kit's chain solver at a 1 mm pitch (a strap is a chain of very short links); the other half is its mirror.
//
// The two pieces, as on any pin-buckle strap:
//   short piece  from the 12 o'clock bar (u = 0) to the buckle's pivot bar P (u = uP), which its end is folded round.
//   long piece   from the 6 o'clock bar the other way (its own length s = 2 * HALF - u). It lies on the loop until the
//                buckle's far bar F, which rests on top of it; between F and P it rises through the buckle's frame; it
//                passes over P and lies on the outside of the short piece from there to its tip, under two keepers.
//   The tang is hinged on P, passes up through one hole of the long piece and rests its tip on F.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { D } from './dims.js';

/** Written figures, mm. Which are measured and which estimated is in the research file. */
export const STRAP = {
  pitch: 1,              // step of the solved curve
  segments: 53,          // 53 steps of curve, then
  head: 15,              // 15 of straight run under the wrist: HALF = 68
  heading0: -42 * DEG,   // the strap leaves the spring bar pointing down by this much
  widthLug: 19.8,        // 0.1 of air each side between the lugs
  widthBuckle: 18,
  taperLength: 55,       // the width narrows over this length from each spring bar, then runs parallel
  thickBar: 2.8,         // thickness where it wraps the spring bar (it must clear the caseband)
  thickLug: 4.4,         // padded: it swells to this by padRise and holds it to padFlat...
  thickEnd: 2.4,         // ...then thins to this by padEnd
  padRise: 7,
  padFlat: 14,
  padEnd: 46,
  lenShort: 66,          // short piece, spring bar to the pivot bar's axis
  lenLong: 115,          // long piece, spring bar to tip
  barR: D.barR,          // radius of a spring bar and of the buckle's pivot bar
  frameLen: 11.5,        // buckle: pivot bar's axis to the far bar's axis
  frameBarR: 1.0,        // half the thickness of the buckle's far bar
  lapGap: 0.12,          // air between the short piece and the long piece lying on it
  holes: 7,
  holePitch: 6,
  holeR: 0.85,
  hole0: 3,              // the hole the tang is in, counted from 0 at the one nearest the lug
  keeperFixed: 7.5,      // centre of the sewn keeper, this far along the short piece back from P
  keeperLoose: 21,       // centre of the sliding keeper
  keeperWidth: 4.6,      // along the strap
  keeperThick: 1.3,
  tipLength: 9,          // the long piece's tip narrows to a rounded point over this length
};

/**
 * The same strap made for a folding clasp, as IWC sells the IW371605 (its blue alligator): only what differs from
 * STRAP. The short piece ends at the clasp's hinge bar P, held by the two posts at the strap's edges; from there the
 * clasp runs on towards 6 o'clock for claspLen, its two blades folded flat on the wrist side of the long piece and its
 * cover plate on the outside. The long piece passes between them, is held by the clasp's pin through one of its holes
 * (the hole pinAt on from P, under the cover), comes out between the posts and lies on the short piece, under the two
 * keepers, as on the pin-buckle strap. Lengths: [E], set so the clasp sits on the straight under the wrist.
 */
export const FOLD_STRAP = {
  ...STRAP,
  clasp: 'fold',
  lenShort: 58,
  lenLong: 112,
  claspLen: 17.5,        // P to the far end of the blades (the cover reaches P + 15.2: clasp.js)
  bladeTop: 0.7,         // the blades' outer face, this far outside the loop's centre line...
  bladeThick: 1.6,       // ...and the two of them together this thick
  pinAt: 14,             // the clasp's pin, this far on from P: the hole after the one seen in the cover's slot
  holes: 8,
  holePitch: 7.2,        // measured [P: clasp macro], as are the 4.6 from the cover's edge to the hole in its slot
  hole0: 3,
  keeperFixed: 7.5,
  keeperLoose: 19,
  thickEnd: 2.1,         // skived thinner towards the clasp than the pin-buckle strap, so the fold round the hinge bar is
                         // small enough for the cover to lie close on the leather beyond it [E]
  lapGap: 0.22,          // at that thickness the stitching stands nearer the lapping piece: a little more air [E]
};

const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** Width of either piece at distance s from its own spring bar. */
export function widthAt(s, o = STRAP) {
  return o.widthLug + (o.widthBuckle - o.widthLug) * Math.min(1, Math.max(0, s / o.taperLength));
}
/** Thickness of either piece at distance s from its own spring bar (the padding thins towards the buckle and tip). */
export function thickAt(s, o = STRAP) {
  if (s < o.padRise) return o.thickBar + (o.thickLug - o.thickBar) * smooth(s / o.padRise);
  return o.thickLug + (o.thickEnd - o.thickLug) * smooth((s - o.padFlat) / (o.padEnd - o.padFlat));
}

/**
 * Solve the strap. Returns
 *   half                  HALF, mm
 *   loop(u)               the loop's centre line: { y, z, ty, tz, ny, nz } with (ty, tz) the unit tangent towards
 *                         increasing u and (ny, nz) the unit normal pointing away from the wrist
 *   at(u, off)            [y, z] of the point `off` mm outside the loop at u (negative: towards the wrist)
 *   short                 { u0: 0, u1: uP, width(u), thick(u) }: the short piece's centre line IS the loop
 *   long                  { s0: 0, s1: lenLong, u(s), lift(s), width(s), thick(s), centre(s) }: its centre line is
 *                         the loop at u(s) = 2 * HALF - s, moved outward by lift(s); centre(s) gives that as
 *                         { y, z, ty, tz, ny, nz } with the tangent towards increasing s (it allows for the lift's slope)
 *   buckle                { uP, uF, P: [y, z], F: [y, z], offF, tangS, tang: { hinge: [y, z], tip: [y, z] } }
 *   holes                 s of each hole's centre on the long piece
 *   keepers               [{ u, width, fixed }] centres on the short piece
 *   failures, summary
 */
export function solveStrap(o = STRAP) {
  const L = solveLoop({ ...o, pin0: [D.barY, D.barZ] });
  const failures = checkLoop(L);
  const N = o.segments, half = N * o.pitch + o.head;

  // The solved half, by distance from the 12 o'clock bar; headings are blended across each joint so the curve has no kinks.
  const sideA = (u) => {
    if (u >= N * o.pitch) {
      const p = L.pins[N], d = u - N * o.pitch;
      return { y: p[0] - d, z: p[1], th: -Math.PI };
    }
    const k = Math.min(N - 1, Math.max(0, Math.floor(u / o.pitch))), f = u / o.pitch - k;
    const a = L.pins[k], b = L.pins[k + 1];
    const thA = L.heading[k], thPrev = k > 0 ? L.heading[k - 1] : thA, thNext = k < N - 1 ? L.heading[k + 1] : -Math.PI;
    const th = f < 0.5 ? (thPrev + thA) / 2 + (thA - (thPrev + thA) / 2) * (f / 0.5) : thA + ((thA + thNext) / 2 - thA) * ((f - 0.5) / 0.5);
    return { y: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, th };
  };
  const loop = (u) => {
    const mirror = u > half, q = sideA(Math.max(0, mirror ? 2 * half - u : u));
    const ty = Math.cos(q.th), tz = Math.sin(q.th);
    return mirror
      ? { y: -q.y, z: q.z, ty, tz: -tz, ny: tz, nz: ty }
      : { y: q.y, z: q.z, ty, tz, ny: -tz, nz: ty };
  };
  const at = (u, off = 0) => { const p = loop(u); return [p.y + p.ny * off, p.z + p.nz * off]; };

  // The buckle on the straight run under the wrist: P where the short piece ends, F a frame length on towards 6 o'clock.
  const fold = o.clasp === 'fold';
  const uP = o.lenShort, uF = uP + (fold ? o.claspLen : o.frameLen);
  const sOf = (u) => 2 * half - u;
  // The long piece's lift off the loop, by its own length s. Under F it is on the loop; over P it clears the short
  // piece's folded end; beyond P it lies on the short piece.
  const lapAt = (s) => (thickAt(sOf(s), o) + thickAt(s, o)) / 2 + o.lapGap;   // centre to centre, lying on the short piece
  const foldR = o.barR + o.thickEnd * 0.5;                                      // the fold's outside radius about P
  const overP = foldR + thickAt(sOf(uP), o) / 2 + 0.1;                          // the long piece's centre over P
  const sF = sOf(uF), sP = sOf(uP);
  // Folding clasp: on the loop until the blades' far end, then up onto them and level under the cover; near P it
  // rides round the fold, its centre overP from P (a soft maximum of the two, so there is no kink where they meet).
  const liftC = fold ? o.bladeTop + o.lapGap + thickAt(sF, o) / 2 : 0;
  const lift = fold ? (s) => {
    if (s <= sF - 3) return 0;
    if (s <= sF) return liftC * smooth((s - sF + 3) / 3);
    if (s <= sP) {
      const a = sP - s, round = Math.sqrt(Math.max(0, overP * overP - a * a)), k = 0.2;
      return 0.5 * (liftC + round + Math.sqrt((liftC - round) ** 2 + k * k));
    }
    return lapAt(s) + (overP - lapAt(s)) * (1 - smooth((s - sP) / 6));
  } : (s) => {
    if (s <= sF + 1) return 0;
    if (s <= sP) return overP * smooth((s - sF - 1) / (sP - sF - 1));
    return lapAt(s) + (overP - lapAt(s)) * (1 - smooth((s - sP) / 6));
  };
  const centre = (s) => {
    const u = sOf(s), p = loop(u), l = lift(s), dl = (lift(s + 0.05) - lift(s - 0.05)) / 0.1;
    // towards increasing s is towards decreasing u
    let ty = -p.ty + p.ny * dl, tz = -p.tz + p.nz * dl;
    const n = Math.hypot(ty, tz); ty /= n; tz /= n;
    // The outward normal is the tangent turned a quarter turn: (tz, -ty) for a tangent that runs towards decreasing u.
    return { y: p.y + p.ny * l, z: p.z + p.nz * l, ty, tz, ny: tz, nz: -ty };
  };

  // The far bar rests on the long piece's outer face; the tang runs from P to its top.
  const offF = fold ? 0 : thickAt(sF, o) / 2 + o.frameBarR;
  const P = at(uP, 0), F = at(uF, offF);
  const tangS = sOf(uP) - (fold ? o.pinAt : 4.2);   // where the tang (or the clasp's pin) passes through the long piece
  const holes = Array.from({ length: o.holes }, (_, i) => tangS + (i - o.hole0) * o.holePitch);
  const keepers = [
    { u: uP - o.keeperFixed, width: o.keeperWidth, fixed: true },
    { u: uP - o.keeperLoose, width: o.keeperWidth, fixed: false },
  ];
  const uTip = sOf(o.lenLong);

  if (fold && o.pinAt < overP + 2) failures.push('the clasp\'s pin is not under the level part of the long piece');
  if (uF + (fold ? 0 : o.frameBarR) + 1 > half + o.head) failures.push(`the buckle's far bar (u ${uF}) runs off the straight under the wrist (ends at ${half + o.head})`);
  if (uP - 2.5 < half - o.head) failures.push(`the buckle's pivot bar (u ${uP}) is not on the straight under the wrist (starts at ${half - o.head})`);
  if (uTip < 14) failures.push(`the long piece's tip reaches u ${uTip.toFixed(1)}, into the lug`);
  if (uTip > keepers[1].u - o.keeperWidth) failures.push(`the long piece's tip (u ${uTip.toFixed(1)}) does not pass the sliding keeper`);
  if (holes[0] < o.padEnd - 4) failures.push(`the first hole (s ${holes[0].toFixed(1)}) is in the padded part`);
  if (holes[holes.length - 1] > o.lenLong - o.tipLength - 6) failures.push('the last hole is in the tip');
  if (!(o.widthLug <= D.lugGap - 0.1)) failures.push(`the strap (${o.widthLug}) does not fit between the lugs (${D.lugGap})`);

  const bottom = at(half, 0);
  const summary = {
    half,
    firstBar: [+D.barY.toFixed(3), +D.barZ.toFixed(3)],
    bottom: bottom.map(v => +v.toFixed(3)),
    widest: +(2 * Math.max(...L.pins.map(p => p[0]))).toFixed(2),
    pivotBar: P.map(v => +v.toFixed(3)),
    farBar: F.map(v => +v.toFixed(3)),
    tipU: +uTip.toFixed(2),
    largestTurnDeg: +(Math.max(...L.turns.map(t => Math.abs(t))) / DEG).toFixed(2),
  };
  return {
    L, half, loop, at, failures, summary,
    short: { u0: 0, u1: uP, width: (u) => widthAt(u, o), thick: (u) => thickAt(u, o) },
    long: { s0: 0, s1: o.lenLong, u: sOf, lift, centre, width: (s) => widthAt(s, o), thick: (s) => thickAt(s, o) },
    buckle: { uP, uF, P, F, offF, tangS, foldR, overP, clasp: fold ? 'fold' : 'pin', liftC, tang: { hinge: P, tip: at(uF, offF + o.frameBarR) } },
    holes, keepers,
  };
}
