// The ABL-100's bracelet as numbers. Pure maths (no three.js), so it loads in node and the loop is checked before a link is drawn.
// bracelet.js and clasp.js both build from solveBand().
//
// How the real one is made (pictures: Horlogeband's spare part 10673140 from both faces, a gold one laid flat with the clasp open, an
// owner's close-up of the first links). Folded steel links in seven rows: a wide link each side and five narrow columns between. The
// wide links and columns 2 and 4 lie side by side ("outer" here); columns 1, 3 and 5 lie half a link behind them ("inner"). So a pin
// crosses the band every half link, and each piece turns on two of them:
//   outer piece k on pins 2k and 2k + 1; inner piece k on pins 2k + 1 and 2k + 2.
// Pin 0 is held by three fingers on the end piece between the lugs.
//
// The clasp is a slider. The SHORT half (12 o'clock) has 13 links and ends in a base with three fingers, to which the cover with CASIO is
// hinged. The LONG half (6 o'clock) has 20 links and a plain tip. It runs through a steel slider that locks on it at any link, and the
// cover folds down over the slider. What is left of the long half, the tail, lies on the wrist side of the short half. So the two halves
// meet one above the other: the short one `step` further out. As it stands here the slider is where the shop's picture has it: 13
// links of the long half before the cover, and a tail of 25 mm beyond the hinge.
import { solveLoop, checkLoop, DEG } from '../../kit/loop.js';

export { DEG };

export const BAND = {
  linksShort: 13,       // [R] whole links on the 12 o'clock side: that is all there are
  linksLong: 20,        // [R] on the 6 o'clock side, and a tip
  segments: 25,         // half links from pin 0 to the clasp's stiff part, each side
  pitch: 2.565,         // [R] pin to pin: half of a 5.13 link
  head: 10.94,          // [R] half of the stiff part: from the last pin to the middle between the two halves
  gap: 0.22,            // [R] between two pieces of a row
  rowGap: 0.10,         // [R] between the rows
  pin0: [22.4, -1.9],   // [R] so that the first link begins at y 22.3, as on Casio's front picture
  heading0: -49 * DEG,  // [R] the first link's direction, from how short the first links look there
  widthLug: 21.2, widthClasp: 15.0, taper: 31,   // [R] narrowing over the first six links
  columns: 5, column: 1.836,   // [R] the five narrow rows, the same width all the way
  thicknessUp: 0.95, thicknessDown: 0.95,   // [E] 1.9 over all, the pins in the middle
  step: 2.05,           // [E] how far the short half lies outside the long one at the clasp
  // [R] the ends of a piece roll over on the outer face; [E] how far
  endR: 0.62, endRoll: 0.55, endLow: 0.5,
  second: 0.6, peak: 0.12, peak2: 0.8, spread2: 0.22,   // [E] the loop's shape, kit/loop.js
  maxTurn: 18 * DEG,    // [E] a pin turns less than this
  // the clasp along the band, from the middle between the halves, towards 12 [R]
  lip: -8.03, hinge: 6.40, baseEnd: 9.66,
};
/** How far a piece runs past its two pins. */
export const overhang = (o = BAND) => (o.pitch * 2 - o.gap) / 2 - o.pitch / 2;
/** The band's width at a distance s along it from pin 0. */
export function widthAt(s, o = BAND) {
  const t = Math.min(1, Math.max(0, (s + overhang(o)) / o.taper)), e = t * (2 - t) * 0.55 + t * 0.45;   // [R] quicker at the lugs
  return o.widthLug + (o.widthClasp - o.widthLug) * e;
}
/** The five columns' edges across the band: [[from, to] ...] from -x to +x. Their rows' own gaps are left out. */
export const columnsAt = (o = BAND) => Array.from({ length: o.columns }, (_, i) => { const x = (i - o.columns / 2) * o.column; return [x + o.rowGap / 2, x + o.column - o.rowGap / 2]; });

/**
 * The side of a piece in its own frame: y along it from its first pin, z out of the band. bend is the turn of the band over the piece,
 * radians: its faces follow the band's own curve, so that neighbouring rows meet without a step. Closed polygon [y, z], anticlockwise seen
 * from +X. runs() gives where its six runs begin: wrist face, corner, end, outer face, end, corner.
 */
export function pieceProfile(y0, y1, bend, o = BAND, n = 8) {
  const L = y1 - y0, k = bend / L, mid = (y0 + y1) / 2, sag = (y) => -k * (y - mid) * (y - mid) / 2 + k * (o.pitch / 2) ** 2 / 2;
  const T = o.thicknessUp, U = o.thicknessDown, r = o.endR, e = o.endRoll, q = o.endLow, pts = [], top = (y) => T + sag(y), low = (y) => -U + sag(y);
  for (let i = 0; i <= n; i++) { const y = y0 + q + (L - 2 * q) * i / n; pts.push([y, low(y)]); }
  for (let i = 1; i <= n; i++) { const a = -Math.PI / 2 + Math.PI / 2 * i / n; pts.push([y1 - q + q * Math.cos(a), low(y1 - q) + q + q * Math.sin(a)]); }
  for (let i = 0; i <= n; i++) { const a = Math.PI / 2 * i / n; pts.push([y1 - e + e * Math.cos(a), top(y1 - e + e * Math.cos(a)) - r + r * Math.sin(a)]); }
  for (let i = 1; i <= n; i++) { const y = y1 - e - (L - 2 * e) * i / n; pts.push([y, top(y)]); }
  for (let i = 1; i <= n; i++) { const a = Math.PI / 2 + Math.PI / 2 * i / n; pts.push([y0 + e + e * Math.cos(a), top(y0 + e + e * Math.cos(a)) - r + r * Math.sin(a)]); }
  for (let i = 0; i < n; i++) { const a = Math.PI + Math.PI / 2 * i / n; pts.push([y0 + q + q * Math.cos(a), low(y0 + q) + q + q * Math.sin(a)]); }
  return pts;
}
export const place = (poly, at, heading) => { const c = Math.cos(heading), s = Math.sin(heading); return poly.map(([y, z]) => [at[0] + y * c - z * s, at[1] + y * s + z * c]); };

/** Pieces on a chain of pins: outer ones from pin 2k, inner ones from 2k + 1, for the pins from `from` on. */
function piecesOn(pins, heading, from, to, o) {
  const over = overhang(o), P = o.pitch, out = [], turn = (j) => (j <= 0 || j >= heading.length ? 0 : heading[j - 1] - heading[j]);
  for (let j = from; j < to; j++) {
    out.push({ row: j % 2 ? 'inner' : 'outer', k: Math.floor(j / 2), pin: j, at: pins[j], heading: heading[j], y0: -over, y1: P + over, bend: (turn(j) + turn(j + 1)) / 2 * (P + 2 * over) / P, s: j * P });
  }
  return out;
}

/**
 * { short, long, seamShort, seamLong, failures, summary }. short is the 12 o'clock half, long the 6 o'clock half, each { pins, heading, pieces }
 * in the (y, z) plane with y counted away from the middle on its own side (turn `long` half a turn about Z to place it).
 * long's pins and pieces run on through the clasp and along the tail: pieces with `inClasp` are clasp.js's to draw, the last one is the tip.
 * Beyond the watch's middle their y is negative, on the other side.
 */
export function solveBand(o = BAND) {
  const failures = [], need = (ok, t) => { if (!ok) failures.push(t); }, P = o.pitch, N = o.segments;
  // `e` bends the lower corner a little nearer the watch on one side and nearer the clasp on the other, until the halves end `step` apart
  const half = (e) => solveLoop({ ...o, peak2: 0.8 + e }), apart = (e) => half(-e).seam[1] - half(e).seam[1] - o.step;
  let lo = 0, hi = 0.09, best = 0;
  for (const s of [1, -1]) if (apart(0) * apart(s * hi) < 0) { let a = 0, b = s * hi; for (let i = 0; i < 50; i++) { best = (a + b) / 2; if (apart(best) * apart(0) > 0) a = best; else b = best; } lo = 1; }
  need(lo === 1, `the halves cannot end ${o.step} apart: ${(apart(0) + o.step).toFixed(2)} to ${(apart(hi) + o.step).toFixed(2)}`);
  const S = half(best), L = half(-best);
  for (const [n, h] of [['short half', S], ['long half', L]]) failures.push(...checkLoop(h).map(f => `${n}: ${f}`));
  const short = { pins: S.pins, heading: [...S.heading, S.headHeading], pieces: [] };
  short.pieces = piecesOn(S.pins, short.heading, 0, N, o);

  // The long half runs on: level through the clasp, then inside the short half. Its own y counts away from 6 o'clock's side, so beyond the
  // middle it is negative. The inside line: the short half's pins, set inwards by `step`, read back from the clasp.
  const line = [];
  for (let j = 0; j <= 60; j++) line.push([o.head - (o.head * 2 - 1.5) * j / 60, L.seam[1]]);
  for (let k = N; k >= 6; k--) {
    const h = (short.heading[Math.min(k, N)] + short.heading[Math.max(0, k - 1)]) / 2, p = S.pins[k];
    if (k < N) line.push([-(p[0] + Math.sin(h) * o.step), p[1] - Math.cos(h) * o.step]);
  }
  // the inside of the short half: its outward normal is (-sin h, cos h) in its own (y, z), so inwards is (sin h, -cos h)
  const at = (() => { const s = [0]; for (let i = 1; i < line.length; i++) s.push(s[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); return (d) => { let i = 1; while (i < s.length - 1 && s[i] < d) i++; const t = (d - s[i - 1]) / (s[i] - s[i - 1]); return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]; }; })();
  const pins = L.pins.slice(), last = 2 * o.linksLong + 1;     // the tip stands on pins 2n and 2n + 1
  let d = 0;
  while (pins.length <= last) {
    const p = pins[pins.length - 1]; let a = d, b = d + 2 * P;
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2, q = at(m); if (Math.hypot(q[0] - p[0], q[1] - p[1]) < P) a = m; else b = m; }
    d = (a + b) / 2; pins.push(at(d));
  }
  const heading = pins.slice(1).map((p, i) => Math.atan2(p[1] - pins[i][1], p[0] - pins[i][0])).map(a => (a > 0.5 ? a - 2 * Math.PI : a));
  const long = { pins, heading, pieces: [] };
  long.pieces = piecesOn(pins, heading, 0, last, o).map(p => ({ ...p, inClasp: p.pin >= N }));
  long.pieces[long.pieces.length - 1].tip = true;

  // ---- checks: the links' own clearances and the steps between the rows, at the loop's angles
  const poly = (p) => place(pieceProfile(p.y0, p.y1, p.bend, o), p.at, p.heading), near = (A, B) => { let m = 99; for (const a of A) for (const b of B) m = Math.min(m, Math.hypot(a[0] - b[0], a[1] - b[1])); return m; };
  let clear = 9, stepMax = 0;
  for (const H of [short, long]) {
    for (const row of ['outer', 'inner']) { const Q = H.pieces.filter(p => p.row === row).map(poly); for (let i = 1; i < Q.length; i++) clear = Math.min(clear, near(Q[i - 1], Q[i])); }
    const over = overhang(o) - o.endRoll, face = (p, y) => { const k = p.bend / (p.y1 - p.y0), m = (p.y0 + p.y1) / 2; return place([[y, o.thicknessUp - k * (y - m) ** 2 / 2 + k * (P / 2) ** 2 / 2]], p.at, p.heading)[0]; };
    for (let i = 1; i < H.pieces.length; i++) {
      const A = H.pieces[i - 1], B = H.pieces[i], h = (A.heading + B.heading) / 2;
      for (const t of [-over, 0, over]) { const u = face(A, P + t), v = face(B, t); stepMax = Math.max(stepMax, Math.abs((v[1] - u[1]) * Math.cos(h) - (v[0] - u[0]) * Math.sin(h))); }
    }
  }
  // the tail must lie free of the short half all along
  const tail = long.pieces.filter(p => p.pin > N + 6).map(p => poly(p).map(([y, z]) => [-y, z])), over12 = short.pieces.filter(p => p.pin > 6).map(poly);
  const free = Math.min(...tail.flatMap(t => over12.map(q => near(t, q))));
  need(clear >= 0.06, `two pieces of a row come within ${clear.toFixed(3)} at a joint, under 0.06`);
  need(stepMax <= 0.06, `neighbouring rows step ${stepMax.toFixed(3)} at a pin, over 0.06`);
  need(free >= 0.05 && free < 0.6, `the tail lies ${free.toFixed(2)} from the short half, not 0.05 to 0.6`);
  need(o.segments === 2 * o.linksShort - 1, `${o.segments} half links to the clasp do not make ${o.linksShort} links`);
  const most = Math.max(...heading.slice(1).map((h, i) => Math.abs(h - heading[i])));
  need(most < o.maxTurn, `the long half bends ${(most / DEG).toFixed(1)} degrees at one pin`);
  const r = (v, n = 2) => +v.toFixed(n), all = [...S.pins, ...L.pins];
  const summary = { failures, links: [o.linksShort, o.linksLong], pin0: [...o.pin0], pins: all.length, seam: [r(S.seam[0], 4), r(S.seam[1])], step: r(L.seam[1] - S.seam[1]), length: r(S.length + L.length, 1),
    maxTurnDeg: r(Math.max(...S.turns.concat(L.turns).map(Math.abs)) / DEG, 1), widest: r(Math.max(...all.map(p => p[0]))), band: { clear: r(clear, 3), step: r(stepMax, 4), tail: r(free, 3) } };
  return { short, long, seamShort: S.seam[1], seamLong: L.seam[1], failures, summary };
}
