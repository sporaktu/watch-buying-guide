// The brown deer leather strap (07 5 19 22FC) as numbers: the loop the closed strap makes, where its two pieces run along
// it, how wide and thick they are, and where the loops, the tip and the folding clasp sit. Pure maths (no three.js, no
// canvas), so node can check it. strap.js and strapclasp.js both build from solveStrap(), which is how they meet.
//
// u runs along the loop from the 12 o'clock spring bar (0) by the wrist's underside (half) to the 6 o'clock bar (2 half).
// h is the height off that line, away from the wrist: the leather's inside face lies at h = -down, its outside at top(s).
//   short piece  u = s, from the 12 o'clock bar to its end at the clasp, uP
//   long piece   u = 2 half - s, from the 6 o'clock bar, through the clasp's cover, over the short piece's end and on along
//                its outside, through both leather loops, to the tip. lift(u) is how far it is raised there.
// The strap has no holes: none show on the maker's pictures; the cover clamps the leather.
// Sources: [R] read off the maker's pictures, scaled by the strap's 19 at the lugs; [E] estimate.
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { D } from './dims.js';

export const STRAP = {
  pitch: 1, segments: 58, head: 14,      // [E] the solved line: 58 short steps, then 14 straight: half = 72
  heading0: -40 * DEG,                   // [E] the strap leaves the spring bar pointing down by this much
  widths: [[0, 19.0], [6, 19.0], [16, 18.2], [28, 17.0], [40, 16.2], [50, 16.0], [120, 16.0]],   // [R]
  tipLen: 11, tipCorner: 1.2,            // [R] the long piece's end is a pointed arch
  lenLong: 111,                          // [E]
  down: 1.5,                             // the inside face under the line: 0.75 of bar and as much of leather
  thickBar: 3.2, thickLug: 3.9, thickEnd: 2.5,     // [R] padded behind the lugs...
  padRise: 5, padFlat: 12, padEnd: 44,             // [E] ...then thinning towards the clasp
  lapGap: 0.12,                          // air between the short piece and the long one lying on it
  coverAt: 2.2, coverLen: 8.0,           // [R] the clasp's cover: its middle this far past the bottom, towards 6 o'clock
  endAt: 8.0,                            // [R] the short piece ends this far before the bottom
  bladeHalf: 18.5,                       // [R] the clasp's long blade reaches this far each way from the bottom
  loops: [8.4, 13.2], loopW: 4.5, loopT: 1.2,      // [R] the two leather loops, back from the short piece's end; thickness [E]
  stitchAt: 6.5,                         // [R] the cream V stitch, back from the tip
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (t) => { const c = clamp(t); return c * c * (3 - 2 * c); };
function curve(T) {   // through the points of a table without corners (monotone cubic)
  const n = T.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((T[i + 1][1] - T[i][1]) / (T[i + 1][0] - T[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (x) => {
    const v = clamp(x, T[0][0], T[n - 1][0]); let i = 0; while (i < n - 2 && v > T[i + 1][0]) i++;
    const w = T[i + 1][0] - T[i][0], t = (v - T[i][0]) / w, a = t * t * (3 - 2 * t), b = t * t * t;
    return T[i][1] * (1 - a) + T[i + 1][1] * a + w * (m[i] * (b - 2 * t * t + t) + m[i + 1] * (b - t * t));
  };
}

/**
 * Solve the strap. `over` replaces figures of STRAP (for the checks). Returns
 *   at(u, h) -> [y, z];  frame(u) -> { y, z, ty, tz, ny, nz } (t along growing u, n away from the wrist)
 *   half, uP (short piece's end), uCover (middle of the clasp's cover), uTip, blade: [u0, u1]
 *   width(s) (full width; the long piece's arch at the tip is in halfAt), halfAt(s, long), thick(s), top(s), lift(u)
 *   loops [{ u, w, t, x, h0, h1 }]: the leather loops' inner half width and inner heights
 */
export function solveStrap(over = {}) {
  const o = { ...STRAP, ...over };
  const L = solveLoop({ pitch: o.pitch, segments: o.segments, head: o.head, heading0: o.heading0, peak: 0.8, spread: 0.5, second: 0, base: 0.6, widthLug: 19, widthClasp: 16, taperLength: 50 }, { pin0: [D.barY, D.barZ] });
  const N = o.segments, half = L.length, mids = L.heading.map((h, k) => (k ? (L.heading[k - 1] + h) / 2 : h));
  mids.push((L.heading[N - 1] - Math.PI) / 2);
  const frame = (u) => {
    const flip = u > half, v = flip ? 2 * half - u : u;
    let y, z, th;
    if (v <= 0) { th = o.heading0; y = L.pins[0][0] + v * Math.cos(th); z = L.pins[0][1] + v * Math.sin(th); }
    else if (v >= N) { y = L.pins[N][0] - (v - N); z = L.pins[N][1]; th = mids[N] + (-Math.PI - mids[N]) * clamp(v - N); }
    else { const k = Math.floor(v), f = v - k, a = L.pins[k], b = L.pins[k + 1]; y = a[0] + (b[0] - a[0]) * f; z = a[1] + (b[1] - a[1]) * f; th = mids[k] + (mids[k + 1] - mids[k]) * f; }
    const c = Math.cos(th), s = Math.sin(th);
    return flip ? { y: -y, z, ty: c, tz: -s, ny: s, nz: c } : { y, z, ty: c, tz: s, ny: -s, nz: c };
  };
  const at = (u, h) => { const p = frame(u); return [p.y + p.ny * h, p.z + p.nz * h]; };
  const width = curve(o.widths);
  const thick = (s) => (s < o.padRise ? o.thickBar + (o.thickLug - o.thickBar) * smooth(s / o.padRise) : o.thickLug + (o.thickEnd - o.thickLug) * smooth((s - o.padFlat) / (o.padEnd - o.padFlat)));
  const top = (s) => thick(s) - o.down;
  const uP = half - o.endAt, uCover = half + o.coverAt, uTip = 2 * half - o.lenLong;
  // the long piece climbs from the loop line, under the cover, to lie on the short piece from its end on
  const lift = (u) => (thick(Math.min(u, uP)) + o.lapGap) * (1 - smooth((u - uP - 0.6) / (uCover + o.coverLen / 2 + 6 - uP - 0.6)));
  const halfAt = (s, long = false) => {
    const w = width(s) / 2, t = clamp((s - (o.lenLong - o.tipLen)) / o.tipLen);
    return long && t > 0 ? w * Math.pow(Math.max(0, 1 - Math.pow(t, 2.1)), 0.62) : w;   // the pointed arch
  };
  const loops = o.loops.map((back) => {
    const u = uP - back, sL = 2 * half - u;
    return { u, w: o.loopW, t: o.loopT, x: Math.max(width(u), width(sL)) / 2 + 0.15, h0: -o.down - 0.12, h1: lift(u) + top(sL) + 0.12 };
  });
  return { o, L, half, frame, at, width, halfAt, thick, top, lift, loops, uP, uCover, uTip, blade: [half - o.bladeHalf, half + o.bladeHalf], long: { len: o.lenLong, uOf: (s) => 2 * half - s }, short: { len: uP, uOf: (s) => s } };
}

/** Everything that must hold. Returns { failures, summary, solved }. */
export function checkStrap(over = {}) {
  const S = solveStrap(over), { o, half, at, lift, top, thick, uP, uTip, loops } = S, bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  bad.push(...checkLoop(S.L));
  need(S.width(0) <= D.lugGap - 0.05, 'the strap is wider than the gap between the lugs');
  need(o.down - D.barR >= 0.5 && top(0) - D.barR >= 0.5, 'the spring bar shows through the leather');
  let back = 99, own = 9, bend = 99;
  for (let u = 0; u <= 2 * half; u += 0.5) {
    const s = Math.min(u, 2 * half - u);
    if (s < 30) for (const h of [-o.down, top(s)]) { const [y, z] = at(u, h); back = Math.min(back, Math.hypot(Math.max(0, Math.abs(y) - D.backR), Math.max(0, D.backZ - z))); }
    const a = S.frame(u - 0.5), b = S.frame(u + 0.5), turn = Math.abs(Math.atan2(a.ty * b.tz - a.tz * b.ty, a.ty * b.ty + a.tz * b.tz));
    if (turn > 1e-6) bend = Math.min(bend, 1 / turn);
    if (u >= uTip && u <= uP) own = Math.min(own, lift(u) - thick(u));
  }
  need(back > 0.3, `the strap comes within ${back.toFixed(2)} of the case back`);
  need(D.barY - Math.max(o.down, top(0)) > Math.sqrt(D.caseR ** 2 - 9.5 ** 2) + 0.2 || D.barY - o.down > D.caseR - 0.2, "the strap's end runs into the case");
  need(own > 0.05, `the long piece lies ${(-own).toFixed(2)} inside the short one`);
  need(bend > 3 * o.down, `the strap bends to a radius of ${bend.toFixed(1)}`);
  loops.forEach((k, i) => need(uTip < k.u - k.w / 2 - 8, `the tip does not pass through loop ${i + 1}`));
  need(loops[1].u + loops[1].w / 2 < loops[0].u - loops[0].w / 2 - 0.15, 'the leather loops touch');
  need(uTip > 14, 'the tip reaches the lugs');
  const n = (v) => +v.toFixed(2);
  return { failures: bad, solved: S, summary: { failures: bad, loop: n(2 * half), shortPiece: n(uP), longPiece: o.lenLong, tip: n(uTip), cover: n(S.uCover), bottom: n(half), backClear: n(back), lapClear: n(own), minBend: n(bend), low: at(half, 0).map(n) } };
}
