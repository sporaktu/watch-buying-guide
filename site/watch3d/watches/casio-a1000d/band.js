// The A1000D-7's bracelet as numbers. Pure maths (no three.js), so it loads in node and the loop is checked before a link
// is drawn. bracelet.js and clasp.js both build from solveBand().
//
// How the real one is made (Helveti's pictures 78118, 78119, 78120 and 78123, Casio's front picture): three rows of folded
// steel links, all 6.6 long, laid like bricks: the middle row half a link behind the outer rows. So a pin crosses the band
// every half link, 3.3 apart, and each piece turns on two of them:
//   outer link k on pins 2k and 2k + 1; middle link k on pins 2k + 1 and 2k + 2.
// Pin 0 is held by a short middle tab on the end bar between the lugs. After the last whole middle link comes the clasp:
// its cover carries a half outer link each side, and the middle link runs right up to the cover.
// As sold the bracelet has 12 whole outer links on the 12 o'clock side and 11 on the 6 o'clock side. It is worn sized: here
// two are out of each side, 10 and 9, so the clasp sits a little off the middle, as it does on the wrist.
import { solveLoop, checkLoop, DEG } from '../../kit/loop.js';

export { DEG };

export const BAND = {
  links12: 10, links6: 9,  // whole outer links a side: [R] 12 and 11 as sold, two taken out of each
  segments: 20,         // half links on the 12 o'clock side (the loop check's own name for it)
  pitch: 3.3,           // [R] pin to pin: half of a 6.6 link
  gap: 0.25,            // [R] between two links of a row
  rowGap: 0.10,         // [R] between the rows
  cover: 10.5,          // [R] the clasp's cover, along the band
  pin0: [20.8, -1.8],   // [R]/[E] so that the first link carries on the line of the lug's front and clears its tip by 0.3
  heading0: -45 * DEG,  // [R] the first link's direction, side picture
  widthLug: 20.9,       // [R] at the first link
  widthClasp: 15.5,     // [R] at the cover
  midLug: 8.8, midClasp: 8.3,   // [R] the middle row
  thicknessUp: 1.05,    // [R] 2.1 thick over all, the pins in the middle
  thicknessDown: 1.05,
  // [R] the ends are nearly full half rounds, with a longer roll on the outer face (78122 and 78123 enlarged)
  endR: 1.0,            // how far down an end comes from the outer face before it stands upright
  endRoll: 1.45,        // how far along the link that roll begins
  endLow: 1.0,          // the round at the wrist face
  maxTurn: 18 * DEG,    // [E] a pin turns less than this
};
/** How far a piece runs past its two pins. */
export const overhang = (o = BAND) => (o.pitch * 2 - o.gap) / 2 - o.pitch / 2;
/** The rigid run from the last pin to the middle of the cover: past the pin, a gap, half the cover. */
export const headOf = (o = BAND) => overhang(o) + o.gap + o.cover / 2;

/** Widths at a distance s along the band from pin 0 of a half `length` long: { band, mid }. */
export function widthsAt(s, length, o = BAND) {
  const t = Math.min(1, Math.max(0, s / (length - o.cover / 2)));
  return { band: o.widthLug + (o.widthClasp - o.widthLug) * t, mid: o.midLug + (o.midClasp - o.midLug) * t };
}

/**
 * The outer face of a piece, in its own frame: y along it from its first pin, z out of the band, and the wrist face under
 * it. bend is the turn of the band over the piece, radians: the top follows the band's own curve, so that neighbouring rows
 * meet without a step. Closed polygon [y, z], anticlockwise seen from +X (y to the right, z up).
 */
export function pieceProfile(y0, y1, bend, o = BAND, n = 10) {
  const L = y1 - y0, k = bend / L, mid = (y0 + y1) / 2, sagAt = (y) => -k * (y - mid) * (y - mid) / 2 + k * (o.pitch / 2) ** 2 / 2;
  const T = o.thicknessUp, U = o.thicknessDown, r = o.endR, e = o.endRoll, q = o.endLow, pts = [];
  const top = (y) => T + sagAt(y), low = (y) => -U + sagAt(y);
  for (let i = 0; i <= n; i++) { const y = y0 + q + (L - 2 * q) * i / n; pts.push([y, low(y)]); }                       // wrist face
  for (let i = 1; i <= n; i++) { const a = -Math.PI / 2 + Math.PI / 2 * i / n; pts.push([y1 - q + q * Math.cos(a), low(y1 - q) + q + q * Math.sin(a)]); }
  for (let i = 0; i <= n; i++) { const a = Math.PI / 2 * i / n; pts.push([y1 - e + e * Math.cos(a), top(y1 - e + e * Math.cos(a)) - r + r * Math.sin(a)]); }
  for (let i = 1; i <= n; i++) { const y = y1 - e - (L - 2 * e) * i / n; pts.push([y, top(y)]); }                        // outer face
  for (let i = 1; i <= n; i++) { const a = Math.PI / 2 + Math.PI / 2 * i / n; pts.push([y0 + e + e * Math.cos(a), top(y0 + e + e * Math.cos(a)) - r + r * Math.sin(a)]); }
  for (let i = 0; i < n; i++) { const a = Math.PI + Math.PI / 2 * i / n; pts.push([y0 + q + q * Math.cos(a), low(y0 + q) + q + q * Math.sin(a)]); }
  return pts;
}
export const place = (poly, origin, heading) => { const c = Math.cos(heading), s = Math.sin(heading); return poly.map(([y, z]) => [origin[0] + y * c - z * s, origin[1] + y * s + z * c]); };

/**
 * One half as pieces. Each: { row: 'outer' | 'mid', k, pin (its first pin's index), at: [y, z], heading, y0, y1 (its ends from
 * that pin), bend, s (distance of its first pin from pin 0), last? }. The two stubs held by rigid parts are there too, marked
 * `rigid`: the end bar's middle tab (heading0) and the half outer links of the cover.
 */
function piecesOf(L, o) {
  const over = overhang(o), P = o.pitch, N = L.pins.length - 1, out = [];
  const turnAt = (j) => (j === 0 ? 0 : -L.turns[j - 1] || 0);   // how much the band bends at pin j, positive round the wrist
  for (let j = 0; j < N; j++) {
    out.push({ row: j % 2 ? 'mid' : 'outer', k: Math.floor(j / 2), pin: j, at: L.pins[j], heading: L.heading[j], y0: -over, y1: P + over,
      bend: (turnAt(j) + turnAt(j + 1)) / 2 * (P + 2 * over) / P, s: j * P });
  }
  out.push({ row: 'mid', k: -1, pin: 0, at: L.pins[0], heading: o.heading0, y0: -2.2, y1: over, bend: 0, s: 0, rigid: 'end bar' });
  out.push({ row: 'outer', k: N / 2, pin: N, at: L.pins[N], heading: L.headHeading, y0: -over, y1: over + o.gap / 2, bend: 0, s: N * P, rigid: 'clasp' });
  return out;
}

/**
 * Both halves: { up, down, shift, failures, summary }. up is the 12 o'clock half and down the 6 o'clock half, each
 * { pins, heading, turns, pieces, length, seam } in the (y, z) plane with y counted away from the middle on its own side
 * (turn `down` half a turn about Z to place it). The cover is level, its middle at y = shift towards 12, z = seamZ.
 */
export function solveBand(o = BAND) {
  const head = headOf(o), nUp = o.segments === BAND.segments ? o.links12 * 2 : o.segments, nDown = o.links6 * 2;
  // The halves have different counts, so the cover sits off the middle by half of the difference. Their ends must still meet at
  // one height: `e` moves the lower bend a little nearer the watch on one side and nearer the clasp on the other until they do.
  const c = -(nUp - nDown) * o.pitch / 2, failures = [];
  const half = (n, sh, e) => solveLoop({ ...o, segments: n, head, pin0: [o.pin0[0] - sh, o.pin0[1]], peak2: 0.8 + e });
  const gapAt = (e) => half(nUp, c, e).seam[1] - half(nDown, -c, -e).seam[1];
  let lo = -0.24, hi = 0.24, e = 0;
  const glo = gapAt(lo);
  if (glo * gapAt(hi) > 0) failures.push(`the two halves cannot meet: their ends are ${glo.toFixed(2)} to ${gapAt(hi).toFixed(2)} apart in height`);
  else for (let i = 0; i < 50; i++) { e = (lo + hi) / 2; if (gapAt(e) * glo <= 0) hi = e; else lo = e; }
  const finish = (n, sh, way) => {
    const L = half(n, sh, way), pins = L.pins.map(p => [p[0] + sh, p[1]]);
    const H = { ...L, pins, seam: [L.seam[0] + sh, L.seam[1]], n };
    failures.push(...checkLoop({ ...L, pins: L.pins }).map(f => `${n / 2} links: ${f}`));
    H.pieces = piecesOf(H, o);
    return H;
  };
  const up = finish(nUp, c, e), down = finish(nDown, -c, -e);
  const need = (ok, t) => { if (!ok) failures.push(t); };
  need(Math.abs(up.seam[1] - down.seam[1]) < 0.01, `the cover is not level: ${up.seam[1].toFixed(3)} and ${down.seam[1].toFixed(3)}`);
  need(nUp === o.links12 * 2, `${nUp / 2} links on the 12 o'clock side, not ${o.links12}`);
  const bands = [up, down].map((H) => {
    const poly = (row) => H.pieces.filter(p => p.row === row && !p.rigid).map(p => place(pieceProfile(p.y0, p.y1, p.bend, o), p.at, p.heading));
    // neighbouring links of a row must not touch at the loop's own angles, on the wrist side above all
    let clear = 9;
    for (const row of ['outer', 'mid']) {
      const Q = poly(row);
      for (let i = 1; i < Q.length; i++) for (const p of Q[i - 1]) for (const q of Q[i]) clear = Math.min(clear, Math.hypot(p[0] - q[0], p[1] - q[1]));
    }
    // the steps between the rows: two neighbouring pieces lie side by side from one's end to the other's, either side of the
    // pin they share. How far their outer faces stand off each other there, short of the rolled ends.
    let step = 0;
    const all = H.pieces.filter(p => !p.rigid), over = overhang(o) - o.endRoll;
    const face = (p, y) => { const k = p.bend / (p.y1 - p.y0), m = (p.y0 + p.y1) / 2; return place([[y, o.thicknessUp - k * (y - m) ** 2 / 2 + k * (o.pitch / 2) ** 2 / 2]], p.at, p.heading)[0]; };
    for (let i = 1; i < all.length; i++) {
      const A = all[i - 1], B = all[i], h = (A.heading + B.heading) / 2;
      for (const d of [-over, -over / 2, 0, over / 2, over]) { const u = face(A, o.pitch + d), v = face(B, d); step = Math.max(step, Math.abs((v[1] - u[1]) * Math.cos(h) - (v[0] - u[0]) * Math.sin(h))); }
    }
    return { clear, step };
  });
  const clear = Math.min(...bands.map(b => b.clear)), step = Math.max(...bands.map(b => b.step));
  need(clear >= 0.08, `two links of a row come within ${clear.toFixed(3)} at a joint, under 0.08`);
  need(step <= 0.05, `neighbouring rows step ${step.toFixed(3)} at a pin, over 0.05`);
  const r = (v, n = 2) => +v.toFixed(n), all = [...up.pins, ...down.pins];
  const summary = { failures, links: [nUp / 2, nDown / 2], pin0: [...o.pin0], pins: all.length, seam: [r(up.seam[0] - c, 4), r(up.seam[1])], shift: r(c), length: r(up.length + down.length, 1),
    maxTurnDeg: r(Math.max(...up.turns.concat(down.turns).map(Math.abs)) / DEG, 1), widest: r(Math.max(...all.map(p => p[0]))), band: { clear: r(clear, 3), step: r(step, 4) } };
  return { up, down, shift: c, seamZ: up.seam[1], failures, summary };
}
