// The rubber and the webbing strap as numbers: the loop the closed strap makes, where its two pieces run along it, how wide and thick they are, and where
// the holes, keepers and the folding clasp's bars sit. Pure maths (no three.js, no canvas), so node can check it. strap.js and buckle.js
// both build from solveStrap(kind), which is how they meet.
//
// u runs along the loop from the case's wall at 12 (0) round to the one at 6 (2 half). The line is the strap's inside face; h is the height off
// it, away from the wrist.
//   short piece  u = s, from the lugs at 12 to the clasp's bar at uBar; its keepers are part of it
//   long piece   u = 2 half - s, from the lugs at 6, through the buckle's frame, over the clasp and the end of the short piece, through the
//                keepers, to its tip
// The clasp stays level under the wrist. Seen from the 3 o'clock side with 12 to the right (the maker's side pictures, leveled, 13 px/mm there):
//   uBar            the bar the short piece hangs on
//   uSmall = +9.5   the small push-button        uBig = +15   the big one, on which the frame turns
//   uTongue = +22   the tongue's bar             uFrame = +30.5   the frame's cross bar, over the strap
//   blades          from -5 to +36.5, one end hinged to the frame's plate at each end pin
// [R] 049430WW00_side_105, 049432WW00_side_104 (work/side-rub.png, work/side-web.png); [E] estimate.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { D, curve, lugTopZ } from './dims.js';

export const CLASP = {
  small: 9.5, big: 15, tongue: 22, frame: 30.5,      // [R] from the bar, along the band
  bladeFrom: -5, bladeTo: 36.5,                       // [R] end pin to end pin 41.5 along the curve, 39 straight
  hole: 26,                                           // [R] the hole in use: the tongue comes up here and lies on the cross bar
  deep: 8.6,                                          // [R] from the strap's inside to the blades' wrist side, at the middle
  frameAir: 0.35,                                     // [E] air between the strap's edge and the frame, each side
};
export const SPECS = {
  rubber: {
    width: [[0, 20.8], [4, 20.7], [12, 20.45], [28, 19.8], [45, 19.1], [62, 18.5], [90, 18.3], [120, 18.2]],   // [R] to 28: the ratio to the untapered bracelet on 408225 and 402992's fronts; then [E]
    panel: [[0, 12.7], [40, 11.8], [70, 11.2], [120, 11.0]],     // [R] the woven panel in the middle
    panel0: 1.0,                                                 // [R] it begins this far from the case
    thick: [[0, 3.4], [6, 3.4], [22, 2.9], [48, 2.5], [120, 2.4]],   // [E] from the side pictures
    keepers: [{ from: 1.2, w: 6.4 }, { from: 7.9, w: 6.4 }],     // [R] back from the bar: one molded piece with a groove between
    keeperT: 1.4, tail: 19.5,                                    // [E]; [R] the tip shows 5 past the keepers on 060124WW00_back_106
    holes: 7, used: 0, holePitch: 6.2, holeR: 1.25,              // [R] soft squares 2.5 across; none beyond the one in use (049628WW00_side_104)
  },
  webbing: {
    width: [[0, 20.6], [12, 20.4], [40, 19.9], [80, 19.6], [120, 19.4]],     // [R] 049432WW00_front_101: hardly any taper
    panel: [[0, 13], [120, 12.4]], panel0: 0,
    thick: [[0, 3.3], [5.5, 3.3], [7.5, 2.3], [120, 2.2]],       // [R] doubled and sewn for the first 6.5
    keepers: [{ from: 5.5, w: 7 }, { from: 17, w: 7 }],          // [R] two sewn loops
    keeperT: 1.6, tail: 29,
    holes: 6, used: 2, holePitch: 6.4, holeR: 0.8,               // [R] round, heat-cut; two beyond the one in use (049432WW00_back_105)
  },
};
export const LOOP = {
  half: 88,             // [E] the same length as the bracelet, wall to clasp middle
  head: 6,              // [E] the level stretch
  start: [19.09, 1.0],   // [R] (y, z) of the inside face at the wall: the outside then lies about half a millimeter under the lugs' tops (side-rub.png)
  heading0: -30 * DEG,  // [R] along the lug's top
  peak: 0.16, spread: 0.2, peak2: 0.74, spread2: 0.17, second: 0.75, base: 0.38,   // [E] the wrist's shape
  claspAt: 16,          // [R] the clasp's bar lies this far before the lowest point, so the clasp hangs in the middle
};

/** Solve one strap, 'rubber' or 'webbing'. `over` replaces figures (for the checks). */
export function solveStrap(kind = 'rubber', over = {}) {
  const o = { ...LOOP, ...CLASP, ...SPECS[kind], ...over }, N = Math.round(o.half - o.head);
  const L = solveLoop({ pitch: 1, segments: N, head: o.half - N, pin0: o.start, heading0: o.heading0, peak: o.peak, spread: o.spread, peak2: o.peak2, spread2: o.spread2, second: o.second, base: o.base });
  const half = L.length, mids = L.heading.map((h, k) => (k ? (L.heading[k - 1] + h) / 2 : h));
  mids.push((L.heading[N - 1] - Math.PI) / 2);
  /** The line at u: { y, z }, its direction (ty, tz) with growing u, and its normal away from the wrist (ny, nz). */
  const frame = (u) => {
    const flip = u > half, v = flip ? 2 * half - u : u;
    let y, z, th;
    if (v <= 0) { th = o.heading0; y = L.pins[0][0] + v * Math.cos(th); z = L.pins[0][1] + v * Math.sin(th); }
    else if (v >= N) { y = L.pins[N][0] - (v - N); z = L.pins[N][1]; th = mids[N] + (-Math.PI - mids[N]) * Math.min(1, v - N); }
    else { const k = Math.floor(v), f = v - k, a = L.pins[k], b = L.pins[k + 1]; y = a[0] + (b[0] - a[0]) * f; z = a[1] + (b[1] - a[1]) * f; th = mids[k] + (mids[k + 1] - mids[k]) * f; }
    const c = Math.cos(th), s = Math.sin(th);
    return flip ? { y: -y, z, ty: c, tz: -s, ny: s, nz: c } : { y, z, ty: c, tz: s, ny: -s, nz: c };
  };
  const at = (u, h) => { const p = frame(u); return [p.y + p.ny * h, p.z + p.nz * h]; };
  const width = curve(o.width), panel = curve(o.panel), thick = curve(o.thick), smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
  const uBar = half - o.claspAt, uHole = uBar + o.hole, uFrame = uBar + o.frame;
  const sHole = 2 * half - uHole, holes = Array.from({ length: o.holes }, (_, i) => sHole + (o.used - i) * o.holePitch);   // from the tip towards the case; holes[used] is the one in use
  const uTip = uBar - o.tail, lenLong = 2 * half - uTip;
  // Over the clasp the long piece rises from the loop's line to lie on the end of the short one.
  const gap = 0.12, lift = (u) => (thick(Math.min(u, uBar)) + gap) * (1 - smooth((u - uBar - 1.5) / 11));
  const keepers = o.keepers.map((k) => {
    const u = uBar - k.from - k.w / 2, s = 2 * half - u;
    return { u, w: k.w, t: o.keeperT, x: Math.max(width(u), width(s)) / 2 + 0.15, h0: -0.12, h1: lift(u) + thick(s) + 0.12 };
  });
  return { kind, o, L, half, frame, at, width, panel, thick, lift, holes, keepers, uBar, uHole, uFrame, uTip, lenShort: uBar, lenLong,
    uSmall: uBar + o.small, uBig: uBar + o.big, uTongue: uBar + o.tongue, blade: [uBar + o.bladeFrom, uBar + o.bladeTo],
    frameIn: Math.max(width(2 * half - uFrame), width(2 * half - uBar - o.big)) / 2 + o.frameAir };
}

/** Everything that must hold. Returns { failures, solved, summary }. */
export function checkStrap(kind = 'rubber', over = {}) {
  const S = solveStrap(kind, over), { o, half, at, lift, thick, holes, keepers, uBar, uTip, uFrame } = S, bad = [], need = (ok, t) => { if (!ok) bad.push(t); };
  bad.push(...checkLoop(S.L));
  need(S.width(0) <= 2 * D.lugIn + 0.001, `the strap (${S.width(0).toFixed(2)}) is wider than the room between the lugs (${2 * D.lugIn})`);
  // its outside against the lugs' top line, as long as it lies between them
  let over_ = 0, under = 0;
  for (let u = 0; u < 4.2; u += 0.3) { const [y, z] = at(u, thick(u)); if (y > 19.1 && y < 22.6) { const d = z - lugTopZ(y); over_ = Math.max(over_, d); under = Math.min(under, d); } }
  need(over_ < 0.45, `the strap stands ${over_.toFixed(2)} over the lugs`); need(under > -1.3, `the strap lies ${(-under).toFixed(2)} below the lugs' tops`);
  let back = 99, own = 9, bend = 99, low = 0, wide = 0;
  for (let u = 0; u <= 2 * half; u += 0.5) {
    const s = Math.min(u, 2 * half - u), [y, z] = at(u, 0);
    if (s > 1 && s < 30) back = Math.min(back, Math.hypot(Math.max(0, Math.abs(y) - D.plateY), Math.max(0, z)));
    const a = S.frame(u - 0.5), b = S.frame(u + 0.5), turn = Math.abs(Math.atan2(a.ty * b.tz - a.tz * b.ty, a.ty * b.ty + a.tz * b.tz));
    if (turn > 1e-6) bend = Math.min(bend, 1 / turn);
    if (u >= uTip && u <= uBar) own = Math.min(own, lift(u) - thick(u));
    low = Math.min(low, z); wide = Math.max(wide, Math.abs(y));
  }
  need(back > 0.25, `the strap comes within ${back.toFixed(2)} of the case back`);
  need(own > 0.05, `the long piece lies ${(-own).toFixed(2)} inside the short one`);
  need(bend > 8, `the strap bends to a radius of ${bend.toFixed(1)}`);
  need(holes[holes.length - 1] > 32, `the last hole is ${holes[holes.length - 1].toFixed(1)} from the lugs`);
  need(Math.abs((S.blade[0] + S.blade[1]) / 2 - half) < 3, 'the clasp does not hang in the middle');
  const tilt = Math.asin(S.frame(S.uBig).tz) / DEG; need(Math.abs(tilt) < 10, `the clasp is tipped ${tilt.toFixed(0)} deg`);
  keepers.forEach((k, i) => need(uTip < k.u - k.w / 2 - 1.5, `the tip does not pass through keeper ${i + 1}`));
  need(keepers[0].u + keepers[0].w / 2 < uBar - 0.5 && uFrame > uBar + 20, 'the first keeper touches the clasp');
  need(keepers[1].u + keepers[1].w / 2 < keepers[0].u - keepers[0].w / 2 - 0.2, 'the keepers touch');
  const n = (v) => +v.toFixed(2);
  return { failures: bad, solved: S, summary: { kind, failures: bad, loop: n(2 * half), shortPiece: n(uBar), longPiece: n(S.lenLong), holes: holes.map(n), depth: n(low), halfWidth: n(wide), backClear: n(back), lapClear: n(own), minBend: n(bend), overLugs: n(over_), underLugs: n(under), clipTiltDeg: n(tilt) } };
}
