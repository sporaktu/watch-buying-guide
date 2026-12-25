// The steel bracelet as numbers. Pure maths (no three.js), so node checks the loop before a link is drawn; bracelet.js and clasp.js
// both build from solveBand().
//
// How the real one is made (Chopard's side picture 278608-3002_05, 39.9 px a mm in the plane of the flank; front, back and clasp):
//   - Three rows. An OUTER link is a pair of pebbles, one each side, on two pins A (nearer the watch) and B, `a` apart. A CENTRE link,
//     as thick and nearly as long, joins pin B of one outer link to pin A of the next, `b` apart. So the chain bends twice a pitch.
//   - Seen from the side a piece is a capsule with round ends about its pins: it turns inside its own round, and the band has no
//     corners. The rows' seams are half a link out of step, like bricks.
//   - Ten outer links a half; the clasp is one more, split at the seam, with two folding blades under it.
//   - No taper: 15.7 wide at the lugs and at the clasp.
export const DEG = Math.PI / 180;

export const BAND = {
  segments: 10,         // [R] outer links a half, counted on the side picture
  linkA: 4.2,           // [R] pin to pin in an outer link: the screw heads stand 2.1 from its middle
  linkB: 2.75,          // [R] pin to pin in a centre link: the pitch less linkA
  pitch: 6.95,          // [R] middle to middle of the outer links, the mean of 6.6 to 7.3
  head: 1.95,           // [R] the clasp's half link: its pin to the seam; 3.15 long in all
  pin0: [19.0, -0.36],  // [R] (y, z) of the first pin, in the round end of the end link's middle piece
  heading0: -33 * DEG,  // [R] the first outer link's direction
  width: 15.7,          // [R] all the way
  centre: 7.1, outer: 4.2, rowGap: 0.1,     // [R] the rows
  up: 1.68, down: 1.62, // [R] half a piece's thickness over and under the line of its pins (3.3 in all)
  endOuter: 1.2,        // [R] an outer piece runs this far past its pins: 6.6 long
  endCentre: 1.78,      // [R] a centre piece this far: 6.3 long
  lean: 6 * DEG,        // [R] front: the outer pieces' ends slant, the inner corner towards the clasp
  groove: 0.35,         // [R] front: the cut down the middle of the centre pieces, wide on every other one, a hairline (0.08) on the rest
  screws: 4,            // [R] the outer links nearest the clasp on each side carry a slotted screw at pin B
  screwR: 0.58,         // [R]
  maxTurn: 13 * DEG,    // a pin turns less than this
  half: 31.8, depth: 48.5,   // [R] the loop of the picture: widest pin from the middle, lowest pin under the first
};
// The turn from outer link to outer link, degrees, traced on the 9-to-6 side of the picture; the last is the one into the clasp.
const TRACED = [15, 19, 18, 19, 15.6, 12.6, 13, 12.3, 11.4, 11];

/** The bracelet's width at a distance along it. It does not taper. */
export const bandWidth = (s, o = BAND) => o.width;

const smoothed = (v, n) => Array.from({ length: n }, (_, k) => {          // resampled to n joints and smoothed
  const at = (i) => v[Math.min(v.length - 1, Math.max(0, i))], u = n > 1 ? k * (v.length - 1) / (n - 1) : 0;
  let s = 0, w = 0;
  for (let i = -4; i <= 4; i += 0.5) { const f = Math.exp(-((i / 1.3) ** 2)), j = Math.floor(u + i); s += f * (at(j) + (at(j + 1) - at(j)) * (u + i - j)); w += f; }
  return s / w;
});

function run(o, k) {
  const N = o.segments, total = -Math.PI - o.heading0, t = smoothed(TRACED, N);
  const w = t.map((v, i) => Math.max(0.5, v * (1 + k * Math.cos(Math.PI * (i + 0.5) / N))));    // k moves the bend towards the watch or the clasp
  const sum = w.reduce((a, b) => a + b, 0), outer = [], centre = [], pins = [[...o.pin0]];
  let h = o.heading0, p = [...o.pin0], s = 0;
  const step = (len, dir) => { p = [p[0] + len * Math.cos(dir), p[1] + len * Math.sin(dir)]; pins.push(p); s += len; };
  for (let i = 0; i < N; i++) {
    const turn = total * w[i] / sum, A = p, sA = s;
    step(o.linkA, h); outer.push({ k: i, A, B: p, heading: h, sA, sB: s });
    const from = p, sF = s;
    step(o.linkB, h + turn / 2); centre.push({ k: i, A: from, B: p, heading: h + turn / 2, sA: sF, sB: s });
    h += turn;
  }
  const seam = [p[0] + o.head * Math.cos(h), p[1] + o.head * Math.sin(h)];
  return { outer, centre, head: { A: p, B: seam, heading: h, sA: s, sB: s + o.head }, pins, seam, turns: w.map((v) => total * v / sum), length: s + o.head };
}

/**
 * A piece's side outline in its own frame, anticlockwise [y, z]: pin A at (0, 0), pin B at (len, 0), +z the outer face. end: how far it
 * runs past its pins; cut: true for the clasp's half link, square at the seam. The outer face is bowed, the wrist face nearly flat.
 */
export function pieceProfile(len, end, { cut = false, o = BAND, steps = 10 } = {}) {
  const pts = [], L = -end, R = cut ? len : len + end, r = end + 0.45, bow = 0.1, mid = (L + R) / 2;
  const top = (y) => o.up - bow * ((y - mid) / (R - mid)) ** 2;
  const corner = (cy, cz, ry, rz, a0) => { for (let i = 0; i <= steps; i++) { const t = (a0 + 90 * i / steps) * DEG; pts.push([cy + ry * Math.cos(t), cz + rz * Math.sin(t)]); } };
  const rz = o.up - 0.1, rd = o.down;       // the ends are rounds: the upper and lower corner meet at the pins' height
  if (cut) { pts.push([R, -o.down + 0.15], [R, top(R) - 0.12]); } else { corner(R - r, 0, r, rd, -90); corner(R - r, 0, r, rz, 0); }
  for (let i = 1; i < 8; i++) { const y = (cut ? R - 0.12 : R - r) + ((L + r) - (cut ? R - 0.12 : R - r)) * i / 8; pts.push([y, top(y)]); }
  corner(L + r, 0, r, rz, 90); corner(L + r, 0, r, rd, 180);
  if (cut) pts.push([R - 0.15, -o.down]);
  return pts;
}
/** A profile placed on the loop. */
export const place = (poly, origin, heading) => { const c = Math.cos(heading), s = Math.sin(heading); return poly.map(([y, z]) => [origin[0] + y * c - z * s, origin[1] + y * s + z * c]); };

const inside = (poly, [y, z]) => { let hit = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if ((b > z) !== (d > z) && y < (c - a) * (z - b) / (d - b) + a) hit = !hit; } return hit; };
/** The least distance between two outlines, below 0 when one runs into the other. */
function clearance(P, Q) {
  let least = 9; const seg = (p, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); return Math.hypot(p[0] - a[0] - t * d[0], p[1] - a[1] - t * d[1]); };
  for (const [A, B] of [[P, Q], [Q, P]]) for (const p of A) { let m = 9; for (let i = 0; i < B.length; i++) m = Math.min(m, seg(p, B[i], B[(i + 1) % B.length])); least = Math.min(least, inside(B, p) ? -m : m); }
  return least;
}

/**
 * Solve the loop and check it: { outer, centre, head, pins, seam, turns, length, failures, summary }. One half, the 12 o'clock side, in
 * the (y, z) plane; the other half is the same turned half a turn about Z. outer[k] and centre[k]: { k, A, B, heading, sA, sB }.
 */
export function solveBand(o = BAND) {
  const f = (k) => run(o, k).seam[0], failures = [], need = (ok, t) => { if (!ok) failures.push(t); };
  let lo = -0.95, hi = 0.95, flo = f(lo);
  if (flo * f(hi) > 0) throw new Error(`bracelet loop cannot close: seam y is ${flo.toFixed(2)} to ${f(hi).toFixed(2)}`);
  for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2, v = f(m); if (v * flo <= 0) hi = m; else { lo = m; flo = v; } }
  const L = run(o, (lo + hi) / 2);
  need(Math.abs(L.seam[0]) < 0.01, `the seam misses the centre line by ${L.seam[0].toFixed(3)}`);
  need(Math.abs(L.head.heading + Math.PI) < 1e-9, 'the clasp is not level');
  need(o.segments === TRACED.length, `${o.segments} links a half, not the ${TRACED.length} counted`);
  need(Math.abs(o.linkA + o.linkB - o.pitch) < 1e-9, 'linkA and linkB do not make the pitch');
  need(Math.abs(o.centre + 2 * o.outer + 2 * o.rowGap - o.width) < 0.05, 'the rows do not make the width');
  L.turns.forEach((t, k) => { need(t < 0, `link ${k + 1} bends backwards`); need(Math.abs(t) / 2 <= o.maxTurn, `a pin after link ${k + 1} turns ${(Math.abs(t) / 2 / DEG).toFixed(1)} degrees`); });
  const jump = Math.max(...L.turns.slice(1).map((t, i) => Math.abs(t - L.turns[i]) / DEG));
  need(jump <= 5, `the turn jumps ${jump.toFixed(1)} degrees from one link to the next, over 5`);
  const widest = Math.max(...L.pins.map((p) => p[0])), low = Math.min(...L.pins.map((p) => p[1]));
  need(Math.abs(widest - o.half) < 0.06 * o.half, `the loop is ${widest.toFixed(1)} to its widest pin; the picture shows ${o.half}`);
  need(Math.abs(o.pin0[1] - low - o.depth) < 0.06 * o.depth, `the loop is ${(o.pin0[1] - low).toFixed(1)} deep; the picture shows ${o.depth}`);
  // no piece may touch the next of its row at the angles of this loop, and the gap between two must not gape
  const O = [...L.outer.map((l) => place(pieceProfile(o.linkA, o.endOuter, { o }), l.A, l.heading)), place(pieceProfile(o.head, o.endOuter, { cut: true, o }), L.head.A, L.head.heading)];
  const C = L.centre.map((l) => place(pieceProfile(o.linkB, o.endCentre, { o }), l.A, l.heading));
  const gaps = [O, C].map((row) => row.slice(1).map((q, i) => clearance(row[i], q))), least = Math.min(...gaps.flat()), most = Math.max(...gaps.flat());
  need(least >= 0.05, `two links of a row come within ${least.toFixed(3)} of each other`);
  need(most <= 0.8, `two links of a row stand ${most.toFixed(2)} apart`);
  // one smooth band: the outer faces' middles against the smooth line through their neighbours
  const tops = [...L.outer, ...L.centre].map((l) => ({ s: (l.sA + l.sB) / 2, p: [(l.A[0] + l.B[0]) / 2 - o.up * Math.sin(l.heading), (l.A[1] + l.B[1]) / 2 + o.up * Math.cos(l.heading)] })).sort((a, b) => a.s - b.s).map((v) => v.p);
  let step = 0; for (let i = 2; i < tops.length - 2; i++) { const q = [0, 1].map((j) => (-tops[i - 2][j] + 4 * tops[i - 1][j] + 4 * tops[i + 1][j] - tops[i + 2][j]) / 6); step = Math.max(step, Math.hypot(q[0] - tops[i][0], q[1] - tops[i][1])); }
  need(step <= 0.45, `the outer faces step ${step.toFixed(2)} off a smooth line`);
  const r = (v, n = 2) => +v.toFixed(n);
  const summary = { failures, pin0: [...o.pin0], seam: L.seam.map((v) => r(v, 4)), links: (o.segments + 1) * 2, pins: L.pins.length * 2, length: r(2 * L.length, 1), widest: r(widest), lowest: r(low),
    gap: [r(least), r(most)], step: r(step, 3), maxTurnDeg: r(Math.max(...L.turns.map((t) => Math.abs(t) / 2)) / DEG, 1), widthAtLug: o.width, widthAtClasp: o.width };
  return { ...L, failures, summary };
}
