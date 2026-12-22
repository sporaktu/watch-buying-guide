// Sinn's fine link bracelet as numbers: the written figures, the five rows, where each piece lies along the chain, the
// solved loop round the wrist, and the smooth line every piece's top follows. Pure maths (no three.js, no canvas), so it
// loads in node and the loop is checked before a link is drawn. bracelet.js (links and end links) and clasp.js (the
// butterfly clasp across the seam) both build from solveBand(). Sources: research/watch3d/sinn-903-jubilaeum.md.
//
// How it is laid out, read off the flat-laid pictures. Five rows, all pieces the same length, laid like bricks: rows 0, 2
// and 4 (outer, centre, outer) are polished and lie level with one another; rows 1 and 3 are satin and lie half a piece
// further on. Every piece holds two pins, every pin ties all five rows, so the chain turns twice in the length of a link:
//   segment k runs from pin k to pin k + 1, h apart, and is one rigid body
//   even segments (0, 2 .. 14)  carry the satin rows 1 and 3
//   odd segments  (1, 3 .. 13)  carry the polished rows 0, 2 and 4
//   a piece runs half a pitch past each of its pins, less half the gap to the next piece of its row
// Pin 0 stands a little outside the spring bar: the end link's three polished fingers end at it and the first satin pieces turn on it, their case
// end cut short (the end link's own satin tabs stand there). Pin N is the clasp's, held the same way by its fingers.
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { D, lugTop, lugUnder } from './dims.js';

/** Written figures, mm. */
export const BAND = {
  pitch: 5.15,         // [R] pin to pin, half a visible link: links 10.3 on centres (10.1 to 10.9 on the flat lay)
  segments: 15,        // [E] pins 0 to 15 in each half: 7 polished links and 8 satin ones, counted on Sinn's sister bracelet lying flat; no picture shows this one whole
  head: 7.4,           // [R] half the clasp, from pin 15 to the seam: its polished ends are 10.0 long
  pin0: [22.9, 0.58],  // [R] outside the spring bar and level with the lugs' tips: the joints then stand where Sinn's front picture has them (24.2 to 25.4 out)
  heading0: -36 * DEG, // [R] the first satin piece carries on down the end link's slope (38 degrees on the side render)
  turn0: 3 * DEG,      // [E] the end link's own line is this much flatter
  widthLug: 21.9,      // [M] 22 between the lugs
  widthClasp: 18.0,    // [R] 0.817 of the width at the lugs on the flat bracelet
  taperLength: 48,     // [R] spent over four and a half links, then parallel
  taperOffset: 0,
  taperLinear: 0.5,
  rowSatin: 3.85,      // [R] front render: rows 1 and 3, the same all along
  rowCentre: 3.85,     // [R] row 2, the same all along; the outer rows take all of the taper, 5.2 to 3.2
  rowGap: 0.08,        // [E] hairline between rows
  endGap: 0.42,        // [R] between two pieces of one row at the pin line; dark, both ends rolled into it
  thicknessUp: 1.65,   // [R] above the pins...
  thicknessDown: 1.85, // [R] ...and below: 3.5 thick, as an outer link on the side render (3.4 to 3.7 with its border)
  firstCut: 1.95,      // [R] the first satin pieces start this much later than the others
  peak: 0.24, spread: 0.3, second: 0.1, base: 0.3, maxTurn: 16 * DEG,
};

/** The five rows across the bracelet at width w: [{ index, polished, x0, x1 }], left to right, inset by half the row gap. */
export function rowsAt(w, o = BAND) {
  const outer = (w - 2 * o.rowSatin - o.rowCentre) / 2, widths = [outer, o.rowSatin, o.rowCentre, o.rowSatin, outer], out = [];
  let x = -w / 2;
  widths.forEach((rw, i) => { out.push({ index: i, polished: i % 2 === 0, x0: x + o.rowGap / 2, x1: x + rw - o.rowGap / 2 }); x += rw; });
  return out;
}

/** Which rows segment k carries. */
export const rowsOf = (k) => (k % 2 === 0 ? [1, 3] : [0, 2, 4]);

/** Bracelet width at a distance s along the chain from pin 0 (before it, between the lugs, the lug width). */
export function bandWidth(s, o = BAND) { return widthAt(Math.max(0, s), o); }

/**
 * The smooth line through the pins, for u in pins (fractions allowed, a little before 0 and past N too): the point and
 * the unit normal pointing away from the wrist, in the loop's (y, z). Every top and underside is this line moved out or in,
 * so pieces of neighbouring rows meet with no step at any joint.
 */
export function smoothLine(L, o = BAND) {
  const N = L.pins.length - 1, p = o.pitch, dir = [];
  const hIn0 = L.heading[0] + o.turn0;
  for (let k = 0; k <= N; k++) {
    const a = k === 0 ? hIn0 : L.heading[k - 1], b = k === N ? L.headHeading : L.heading[k];
    dir.push((a + b) / 2);
  }
  const straight = (P, th, d) => ({ P: [P[0] + d * Math.cos(th), P[1] + d * Math.sin(th)], N: [-Math.sin(th), Math.cos(th)] });
  return (u) => {
    if (u <= 0) return straight(L.pins[0], dir[0], u * p);
    if (u >= N) return straight(L.pins[N], L.headHeading, (u - N) * p);
    const k = Math.min(N - 1, Math.floor(u)), t = u - k, t2 = t * t, t3 = t2 * t, A = L.pins[k], B = L.pins[k + 1];
    const ca = [Math.cos(dir[k]), Math.sin(dir[k])], cb = [Math.cos(dir[k + 1]), Math.sin(dir[k + 1])];
    const f = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, -2 * t3 + 3 * t2, t3 - t2], g = [6 * t2 - 6 * t, 3 * t2 - 4 * t + 1, -6 * t2 + 6 * t, 3 * t2 - 2 * t];
    const P = [0, 1].map(i => f[0] * A[i] + f[1] * p * ca[i] + f[2] * B[i] + f[3] * p * cb[i]);
    const T = [0, 1].map(i => g[0] * A[i] + g[1] * p * ca[i] + g[2] * B[i] + g[3] * p * cb[i]), l = Math.hypot(T[0], T[1]);
    return { P, N: [-T[1] / l, T[0] / l] };
  };
}

/** Where segment k's pieces start and end, in pins: [u0, u1]. */
export function spanOf(k, o = BAND) {
  const g = o.endGap / 2 / o.pitch;
  return [k - 0.5 + g + (k === 0 ? o.firstCut / o.pitch : 0), k + 1.5 - g];
}

/**
 * The smooth line moved `off` mm away from the wrist over segment k's length, as points [y, z] in the segment's own frame
 * (its first pin at (0, 0), its second at (pitch, 0), +z away from the wrist), n steps, from its start to its end.
 */
export function faceOf(L, k, off, { n = 16, o = BAND, line = smoothLine(L, o) } = {}) {
  const [u0, u1] = spanOf(k, o), A = L.pins[k], c = Math.cos(L.heading[k]), s = Math.sin(L.heading[k]), out = [];
  for (let i = 0; i <= n; i++) {
    const q = line(u0 + (u1 - u0) * i / n), y = q.P[0] + q.N[0] * off - A[0], z = q.P[1] + q.N[1] * off - A[1];
    out.push([y * c + z * s, -y * s + z * c]);
  }
  return out;
}

/** Solve the loop and check it. Returns { L, line, failures, summary }. */
export function solveBand(o = BAND) {
  const L = solveLoop(o, { pin0: o.pin0 }), failures = checkLoop(L), N = o.segments, line = smoothLine(L, o);
  const rows = rowsAt(bandWidth(0, o), o);
  if (rows[0].x0 < -D.lugGap / 2 || rows[4].x1 > D.lugGap / 2) failures.push('the end link is wider than the gap between the lugs');
  if (rowsAt(o.widthClasp, o)[0].x1 - rowsAt(o.widthClasp, o)[0].x0 < 3) failures.push('the outer rows are too narrow at the clasp');
  // Between the lugs the band stands proud of them, as on the side render (up to 1.4 mm), but not more.
  for (const u of [0, 0.25, 0.45]) {
    const q = line(u), y = q.P[0] + q.N[0] * o.thicknessUp, z = q.P[1] + q.N[1] * o.thicknessUp;
    if (y < D.lugTipY && z > lugTop(y) + 1.5) failures.push(`the first links stand ${(z - lugTop(y)).toFixed(2)} above the lugs at y ${y.toFixed(1)}`);
  }
  L.pins.forEach((p, k) => {
    if (k > 1 && p[1] + o.thicknessUp > lugUnder(Math.min(Math.abs(p[0]), D.lugTipY)) && Math.abs(p[0]) < D.lugTipY) failures.push(`pin ${k} is inside the lugs`);
    if (p[1] + o.thicknessUp > D.backZ && Math.abs(p[0]) < D.backR) failures.push(`pin ${k} sits inside the case back`);
  });
  if (bandWidth(L.s[N], o) > o.widthClasp + 0.01) failures.push('the taper is not spent before the clasp');
  const summary = {
    failures,
    pin0: o.pin0,
    seam: L.seam.map(v => +v.toFixed(4)),
    pins: (N + 1) * 2,
    polishedLinksPerHalf: Math.floor(N / 2),
    satinLinksPerHalf: Math.ceil(N / 2),
    length: +(2 * L.length).toFixed(1),
    maxTurnDeg: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(1),
    turnsDeg: L.turns.map(t => +(Math.abs(t) / DEG).toFixed(1)),
    widthAtLug: +bandWidth(0, o).toFixed(2),
    widthAtClasp: +bandWidth(L.s[N], o).toFixed(2),
    lastPin: L.pins[N].map(v => +v.toFixed(3)),
    widest: +(2 * Math.max(...L.pins.map(p => p[0]))).toFixed(2),
  };
  return { L, line, failures, summary };
}
