// The Marbella's links as closed solids, shared by bracelet.js (H links, centre plates) and clasp.js (the two short links, pins).
// Every piece is one skin with true normals: a rounded side profile swept across, walls cut to its plan, and a rolled edge of `e`
// between any two faces. No canvas and no materials: it loads in node. Sizes: band.js; sources: research/watch3d/timex-q-marbella-blue.md.
//
// A piece's own frame: x across the band, y along it from the piece's first pin, z outwards from the pins.
import { BAND, bandHalf, plateHalf } from './band.js';
import { mix, unit, smooth } from './solids.js';

// NOT IN DIMS: `flat` 0.1, not band.js's 0.6. With 0.6 the band lies so flat beside the clasp that the short links would lean outwards
// from it; picture 03 has them level with the cover, the line of their pins rising 11.8 and 21 degrees from the clasp's.
export const BRACELET = { ...BAND, flat: 0.1 };

export const LINK = {
  edge: 0.12,          // [R] rolled long edges on the flanks (picture 07 shows them soft)
  notchEdge: 0.08,     // [R] and round the notches
  corner: 0.16,        // [E] the roll between a bevel and its neighbours
  fillet: 0.3,         // [R] corners of the notches, pictures 04 and 07
  archAlong: 0.05, archAcross: 0.05,   // [E] how far the outer face falls to its ends and to its sides
  ringR: 0.62, pinR: 0.51,             // [R] picture 03: dark ring 1.25 across, pin 1.02
  firstEnd: -1.53,     // NOT IN DIMS: [R] the first plate runs this far past the lug's pin, not 0.95, and has no bevel there: its face meets the case in a
                       // hairline (pictures 01, 05); 0.12 short of the notch's floor
  stubTilt: 9,         // NOT IN DIMS: [R] degrees the short link's faces lean from the line of its two pins: 10 (picture 03, both sides)
  stubPast: 1.43,      // NOT IN DIMS: [R] how far it runs past the clasp's pin
  stubCut: 1.87, tongue: 8.25,   // NOT IN DIMS: [R] corner cut-outs start this far before the clasp's pin; half width between them
};

/** A piece's place: from its own frame to the watch's. `turn` -1 is the half towards 6, turned half a turn about Z. */
export function frame(at, heading, turn = 1) {
  const c = Math.cos(heading), s = Math.sin(heading);
  return { p: ([x, y, z]) => [turn * x, turn * (at[0] + y * c - z * s), at[1] + y * s + z * c], n: ([x, y, z]) => [turn * x, turn * (y * c - z * s), y * s + z * c] };
}

/** A closed side profile, anticlockwise seen from +X, from corners [y, z, radius]: points { y, z, n, u } (u: the way round), extra ones at
 *  the heights along the band listed in `ys` and no two further apart than `most` on the flats. */
export function profile(corners, ys = [], most = 1.4) {
  const out = [], m = corners.length, put = (y, z, n) => out.push({ y, z, n });
  for (let i = 0; i < m; i++) {
    const a = corners[(i + m - 1) % m], p = corners[i], b = corners[(i + 1) % m], d = unit([p[0] - a[0], p[1] - a[1]]), f = unit([b[0] - p[0], b[1] - p[1]]);
    const n0 = [d[1], -d[0]], n1 = [f[1], -f[0]], cross = d[0] * f[1] - d[1] * f[0], turn = Math.atan2(cross, d[0] * f[0] + d[1] * f[1]), r = p[2], t = r * Math.tan(Math.abs(turn) / 2), way = Math.sign(cross);
    const c = [p[0] - d[0] * t - n0[0] * r * way, p[1] - d[1] * t - n0[1] * r * way], k = Math.max(2, Math.ceil(Math.abs(turn) / 0.27)), a0 = Math.atan2(n0[1], n0[0]);
    for (let j = 0; j <= k; j++) { const w = a0 + turn * j / k, n = j === 0 ? n0 : j === k ? n1 : [Math.cos(w), Math.sin(w)]; put(c[0] + n[0] * r * way, c[1] + n[1] * r * way, n); }
  }
  const full = [];
  for (let i = 0; i < out.length; i++) {
    const p = out[i], q = out[(i + 1) % out.length], same = Math.abs(p.n[0] - q.n[0]) + Math.abs(p.n[1] - q.n[1]) < 1e-6, l = Math.hypot(q.y - p.y, q.z - p.z); full.push(p);
    if (!same) continue;
    const cuts = ys.map(y => (y - p.y) / (q.y - p.y || 1e9)).filter(t => t > 1e-4 && t < 1 - 1e-4).concat(0, 1).sort((a, b) => a - b).filter((t, j, L) => !j || t - L[j - 1] > 1e-5), all = [];
    for (let j = 1; j < cuts.length; j++) { const n = Math.ceil((cuts[j] - cuts[j - 1]) * l / most); for (let h = j === 1 ? 1 : 0; h < n; h++) all.push(mix(cuts[j - 1], cuts[j], h / n)); }
    for (const t of all) if (t > 0) full.push({ y: mix(p.y, q.y, t), z: mix(p.z, q.z, t), n: p.n });
  }
  let u = 0; full.forEach((p, i) => { if (i) u += Math.hypot(p.y - full[i - 1].y, p.z - full[i - 1].z); p.u = u; });
  return full;
}
/** The profile of a link or a plate: 45 degree bevels outside, rounds on the wrist side (band.js pieceProfile), with rolled corners. */
export const bandCorners = (y0, y1, o = BRACELET) => [[y0, -o.down, o.under], [y1, -o.down, o.under], [y1, o.up - o.bevel, LINK.corner], [y1 - o.bevel, o.up, LINK.corner], [y0 + o.bevel, o.up, LINK.corner], [y0, o.up - o.bevel, LINK.corner]];

/** Turn a closed ring of rows so that it starts at row i, then keep those the test allows, in order. */
const from = (ring, i) => [...ring.slice(i), ...ring.slice(0, i)];
const part = (ring, ok) => { const n = ring.length; let i = 0; while (i < n && !(ok(ring[i]) && !ok(ring[(i + n - 1) % n]))) i++; return i === n ? ring : from(ring, i).slice(0, from(ring, i).findIndex(p => !ok(p)) < 0 ? n : from(ring, i).findIndex(p => !ok(p))); };

/** Draws one piece into `sheets` under `key`. `arch(x, y)`: how far the outer face falls there (nothing at the pins, all of it outside). */
export class Piece {
  constructor(sheets, key, place, { seed = 0, arch = null, up = BRACELET.up } = {}) { Object.assign(this, { sheets, key, place, arch, up }); this.du = (seed * 3.77) % 9; this.dv = (seed * 5.31) % 9; }
  v(p, n, uv, g = 1) {
    let [x, y, z] = p, [a, b, c] = n;
    if (this.arch && z > 0) {
      const w = Math.min(1, z / this.up), h = 1e-3, f = this.arch, k = f(x, y), ax = (f(x + h, y) - f(x - h, y)) / (2 * h), ay = (f(x, y + h) - f(x, y - h)) / (2 * h);
      z -= k * w; a += c * ax * w; b += c * ay * w;
    }
    return { p: this.place.p([x, y, z]), n: this.place.n(unit([a, b, c])), uv: [uv[0] + this.du, uv[1] + this.dv], g };
  }
  /** How far a point is brought in by the arch. */
  drop(x, y, z) { return this.arch && z > 0 ? this.arch(x, y) * Math.min(1, z / this.up) : 0; }
  /** Darker where a face looks into a gap between two pieces. */
  shade(n) { return 1 - 0.45 * smooth((Math.abs(n[0]) - 0.8) / 0.2); }
  /** The skin over a run of rows, from x = a(row) to b(row). */
  skin(rows, a, b, cols, closed = false) {
    const R = closed ? [...rows, { ...rows[0], u: rows.at(-1).u + Math.hypot(rows[0].y - rows.at(-1).y, rows[0].z - rows.at(-1).z) }] : rows;
    this.sheets.grid(this.key, R.length, cols + 1, (i, j) => { const p = R[i], x = mix(a(p), b(p), j / cols); return this.v([x, p.y, p.z], [0, ...p.n], [p.u, x], this.shade(p.n)); });
  }
  /** The rolled edge from the skin (points { x, y, z, n, m, u }, m: the way the wall below faces, in plan) to the wall. Returns the wall's edge. */
  roll(list, e, g = 1) {
    const at = (p, a) => { const c = Math.cos(a), s = Math.sin(a), k = [p.m[0], p.m[1], 0], n = [0, ...p.n]; return { p: [p.x, p.y, p.z].map((v, i) => v + e * (n[i] * (c - 1) + k[i] * s)), n: n.map((v, i) => v * c + k[i] * s) }; };
    this.sheets.grid(this.key, list.length, 4, (i, j) => { const p = list[i], q = at(p, j * Math.PI / 6); return this.v(q.p, q.n, [p.u ?? p.y, p.x + j * 0.04], mix(this.shade(p.n), Math.min(g, this.shade(p.n)), j / 3)); });
    return list.map(p => ({ ...at(p, Math.PI / 2), m: p.m, u: p.u }));
  }
  /** A flat wall inside a closed run of edge points, with round holes [y, z, r]; x: its place at y. */
  wall(edge, m, x, holes = [], g = 1) {
    const ring = ([y, z, r], n = 28) => Array.from({ length: n }, (_, i) => [y + r * Math.cos(2 * Math.PI * i / n), z + r * Math.sin(2 * Math.PI * i / n)]);
    const line = edge.filter((q, i) => { const o = edge[(i + edge.length - 1) % edge.length]; return Math.hypot(q.p[1] - o.p[1], q.p[2] - o.p[2]) > 1e-5; });   // a point met twice would tear the face
    this.sheets.face(this.key, line.map(q => [q.p[1], q.p[2], q.p[0]]), holes.map(h => (h.length === 3 && !Array.isArray(h[0]) ? ring(h) : h)), ([y, z, at]) => this.v([at ?? x(y), y, z], [m[0], m[1], 0], [y, z - this.drop(at ?? x(y), y, z)], g));
  }
  /** A wall between two edges, one over the other. */
  ruled(A, B, g = () => 1, rows = 4) {
    const run = [0]; for (let i = 1; i < A.length; i++) run.push(run[i - 1] + Math.hypot(A[i].p[0] - A[i - 1].p[0], A[i].p[1] - A[i - 1].p[1]));
    this.sheets.grid(this.key, A.length, rows + 1, (i, j) => { const t = j / rows; return this.v(A[i].p.map((v, c) => mix(v, B[i].p[c], t)), [A[i].m[0], A[i].m[1], 0], [mix(A[i].p[2], B[i].p[2], t), run[i]], g(t)); });
  }
  /** A round pin end, flush in a flank at (y, z), in its dark ring. x(y): the flank; way: +1 or -1. `gap`: the key of the dark. */
  pin(way, x, y, z, gap = 'gap', R = LINK.ringR, r = LINK.pinR) {
    const N = 28, c = (i) => Math.cos(2 * Math.PI * i / N), s = (i) => Math.sin(2 * Math.PI * i / N), deep = 0.2, at = (i, rr, d) => { const yy = y + rr * c(i); return [way * (x(yy) - d), yy, z + rr * s(i)]; };
    // the hole: its wall stands a hair outside the flank's own hole so the two pieces share no corner
    this.sheets.grid(gap, 3, N + 1, (i, j) => this.v(at(j, i < 2 ? R + 0.004 : r - 0.1, i ? deep : 0.012), i < 2 ? [0, -c(j), -s(j)] : [way, 0, 0], [0, 0]));
    const e = 0.07, run = [[r, deep + 0.05, 1, 0], [r, e, 1, 0], [r - e * 0.3, e * 0.3, 0.7, 0.7], [r - e, 0, 0, 1], [0, 0, 0, 1]];
    this.sheets.grid(this.key, run.length, N + 1, (i, j) => { const [rr, d, a, b] = run[i]; return this.v(at(j, rr, d), [way * b, a * c(j), a * s(j)], [rr * c(j), rr * s(j)]); });
  }
  /** A dark block behind a seam, a piece of its own that lies inside the steel on both sides of the seam. */
  block(key, [x0, x1], [y0, y1], [z0, z1]) {
    const P = [[x0, x1], [y0, y1], [z0, z1]];
    for (let a = 0; a < 3; a++) for (const w of [0, 1]) { const b = (a + 1) % 3, c = (a + 2) % 3, n = [0, 0, 0]; n[a] = w ? 1 : -1; this.sheets.grid(key, 2, 2, (i, j) => { const p = [0, 0, 0]; p[a] = P[a][w]; p[b] = P[b][i]; p[c] = P[c][j]; return { p: this.place.p(p), n: this.place.n(n), uv: [0, 0] }; }); }
  }
}

const archOf = (mid, long, half) => (x, y) => LINK.archAlong * ((y - mid) / (long / 2)) ** 2 + LINK.archAcross * (x / half) ** 2;
/** Dark in the slits beside a plate and in the gap between the two links that meet over it. `half`: the band there, `beside`: the notch. */
function dark(P, hp, beside, half, o, { slit = [-0.5, o.pitch + 0.5] } = {}) {
  const m = o.pitch / 2;
  for (const w of [1, -1]) {
    const x = (a, b) => (w > 0 ? [a, b] : [-b, -a]);
    P.block('gap', x(hp - 0.1, beside + 0.1), slit, [-0.3, 0.7]);
    P.block('gap', x(beside - 0.04, half - 0.6), [m - 0.55, m + 0.55], [-0.15, 0.9]);
  }
}

/** The notch at one end of a link: `way` -1 at its first end, +1 at its second; N its half width, root its floor. */
function notch(way, root, N) {
  const r = LINK.fillet, e = LINK.notchEdge, cy = root + way * r, steps = [0, 1, 2, 3, 4].map(k => k * Math.PI / 8);
  const ys = steps.map(a => cy - way * (r + e) * Math.sin(a)), past = (y) => way * (cy - y);     // how far beyond the corner's centre, towards the bar
  return { way, root, N, ys, last: ys[4], first: cy, inside: (y) => past(y) <= r + e + 1e-6, tip: (y) => past(y) <= 1e-6,
    x: (y) => { const a = Math.asin(Math.min(1, Math.max(0, past(y) / (r + e)))); return N - r + (r + e) * Math.cos(a); },
    m: (y) => { const a = Math.asin(Math.min(1, Math.max(0, past(y) / (r + e)))); return [-Math.cos(a), way * Math.sin(a)]; } };
}
/** The walls of a notch: both legs' sides, the round corners, the floor. rows: the ring of the profile. */
function cutNotch(P, rows, k, cols) {
  const e = LINK.notchEdge, run = part(rows, p => k.inside(p.y)), sides = [1, -1].map(w => P.roll(run.map(p => { const m = k.m(p.y); return { ...p, x: w * k.x(p.y), m: [w * m[0], m[1]] }; }), e, 0.62));
  const isTip = run.map(p => k.tip(p.y)), a = isTip.indexOf(true), b = isTip.lastIndexOf(true), dim = (t) => 0.3 + 0.3 * (2 * t - 1) ** 2;
  [1, -1].forEach((w, i) => P.wall(sides[i].slice(a, b + 1), [-w, 0], () => w * k.N, [], 0.6));
  const xe = k.N - LINK.fillet, floor = (p) => P.roll(Array.from({ length: cols + 1 }, (_, j) => ({ ...p, x: mix(xe, -xe, j / cols), m: [0, k.way] })), e, 0.62);
  const A = floor(run[0]), B = floor(run.at(-1)), S0 = sides[0].slice(0, a + 1).reverse(), S1 = sides[1].slice(0, a + 1), T0 = sides[0].slice(b), T1 = sides[1].slice(b).reverse();
  P.ruled(S0, T0, dim); P.ruled(A, B, dim); P.ruled(S1, T1, dim);
}

/** An H link: legs the full length, a bar between two notches. */
export function drawLink(sheets, piece, turn, seed, o = BRACELET) {
  const { y0, y1, s } = piece, half = (y) => bandHalf(s + y, { band: [[s + y0, bandHalf(s + y0, o)], [s + y1, bandHalf(s + y1, o)]] }), m = (y0 + y1) / 2, e = LINK.edge;
  const P = new Piece(sheets, 'steel', frame(piece.at, piece.heading, turn), { seed, arch: archOf(m, y1 - y0, half(m)) });
  const A = notch(-1, o.pitch / 2 - o.bridge / 2, plateHalf(s - o.pitch / 2, o) + o.rowGap), B = notch(1, o.pitch / 2 + o.bridge / 2, plateHalf(s + 1.5 * o.pitch, o) + o.rowGap);
  const rows = profile(bandCorners(y0, y1, o), [...A.ys, ...B.ys]);
  const inner = (y) => (A.inside(y) ? A.x(y) : B.inside(y) ? B.x(y) : mix(A.x(A.last), B.x(B.last), (y - A.last) / (B.last - A.last)));
  for (const w of [1, -1]) P.skin(rows, p => w * inner(p.y), p => w * (half(p.y) - e * Math.hypot(1, half(1) - half(0))), 4, true);
  const bar = (p) => p.y >= A.last - 1e-6 && p.y <= B.last + 1e-6, cols = 8;
  for (const up of [true, false]) P.skin(rows.filter(p => bar(p) && (p.z > 0) === up), p => -inner(p.y), p => inner(p.y), cols);
  cutNotch(P, rows, A, cols); cutNotch(P, rows, B, cols);
  flanks(P, rows, half, e, piece.pinEnd ? [[0, 0]] : []);
  P.block('gap', [-A.N - 0.1, A.N + 0.1], [0.45, A.root + 0.12], [-0.5, 0.7]);
  P.block('gap', [-B.N - 0.1, B.N + 0.1], [B.root - 0.12, o.pitch - 0.45], [-0.5, 0.7]);
}
/** Both flat sides of a piece whose side profile is `rows`, x = half(y), with pin ends at [y, z]. */
export function flanks(P, rows, half, e, pins = [], g = 1) {
  const slope = (half(1) - half(0)), l = Math.hypot(1, slope);
  for (const w of [1, -1]) {
    const m = [w / l, -slope / l], edge = P.roll([...rows, rows[0]].map(p => ({ ...p, x: w * (half(p.y) - e * l), m })), e, g).slice(0, -1);
    P.wall(edge, m, y => w * half(y), pins.map(([y, z]) => [y, z, LINK.ringR]), g);
    for (const [y, z] of pins) P.pin(w, half, y, z);
  }
}

/** A centre plate. */
export function drawPlate(sheets, piece, turn, seed, o = BRACELET, beside = null) {
  const { y1, s } = piece, y0 = piece.k ? piece.y0 : LINK.firstEnd, hp = plateHalf(s + o.pitch / 2, o), half = bandHalf(s + o.pitch / 2, o), m = (y0 + y1) / 2, e = LINK.notchEdge;
  const P = new Piece(sheets, 'steel', frame(piece.at, piece.heading, turn), { seed, arch: archOf(o.pitch / 2, o.pitch + 2 * o.linkPast, half) });
  if (piece.k > 0) {
    const rows = profile(bandCorners(y0, y1, o));
    P.skin(rows, () => -hp + e, () => hp - e, 8, true); flanks(P, rows, () => hp, e, [], 0.75);
    dark(P, hp, hp + o.rowGap, half, o);
    return;
  }
  // Plate 0: two square pockets on the wrist side, open to the plate's sides, a pull of the quick-release spring bar in each.
  const Y = [-0.3, 2.2], roof = 0.75, wide = 2.3, xp = hp - wide, k = LINK.corner;     // [R] pocket 2.3 by about 2.3 (picture 05), its depth [E]
  const full = profile([...bandCorners(y0, y1, o).slice(0, 4), [y0, o.up, 0.13]], [Y[0] - 0.09, Y[1] + 0.09]);
  const low = -o.down, pocket = profile([[Y[0] - 1, low, 0], [Y[0], low, 0.09], [Y[0], roof, 0.1], [Y[1], roof, 0.1], [Y[1], low, 0.09], [Y[1] + 1, low, 0], [Y[1] + 1, -4, 0], [Y[0] - 1, -4, 0]]).filter(p => p.z > low - 1e-6 && p.y > Y[0] - 0.0901 && p.y < Y[1] + 0.0901);
  // the ring as it runs past the pocket: the wrist face out, the pocket's three walls in
  const over = part(full, p => p.z < 0 && p.y >= Y[0] - 0.0901 && p.y <= Y[1] + 0.0901), cut = [...pocket, ...part(full, p => !over.includes(p) || p === over[0] || p === over.at(-1))];
  { let u = 0; cut.forEach((p, i) => { if (i) u += Math.hypot(p.y - cut[i - 1].y, p.z - cut[i - 1].z); cut[i] = { ...p, u }; }); }
  P.skin(full, () => -xp, () => xp, 6, true);
  for (const w of [1, -1]) {
    P.skin(cut, () => w * xp, () => w * (hp - e), 3, true);
    const edge = P.roll([...cut, cut[0]].map(p => ({ ...p, x: w * (hp - e), m: [w, 0] })), e, 0.75).slice(0, -1); P.wall(edge, [w, 0], () => w * hp, [], 0.75);
    P.wall([...pocket, ...over.slice(1, -1).reverse()].map(p => ({ p: [w * xp, p.y, p.z] })), [w, 0], () => w * xp, [], 0.45);
    // the bar, out into the lug, and the ball-ended pull on it
    const rod = (r, x0, x1) => { const E = [[0, x0, -1], [r - 0.05, x0, -1], [r, x0 + 0.05, 0], [r, x1 - 0.05, 0], [r - 0.05, x1, 1], [0, x1, 1]]; P.sheets.grid('polish', 6, 17, (i, j) => { const a = j * Math.PI / 8, [q, x, k] = E[i], c = Math.cos(a), d = Math.sin(a), f = k ? 0.05 : 1; return P.v([w * x, q * c, q * d], [w * k, f * c, f * d], [0, 0], 0.8); }); };
    rod(0.3, xp - 0.1, 7.95); rod(0.42, xp + 0.02, xp + 0.45);
    const ball = [w * (xp + 0.72), 0.75, -0.42], R = 0.44; P.sheets.grid('polish', 13, 21, (i, j) => { const a = i * Math.PI / 12, b = j * Math.PI / 10, n = [Math.cos(a), Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b)]; return P.v(ball.map((c, q) => c + R * n[q]), n, [0, 0]); });
    P.sheets.grid('polish', 2, 13, (i, j) => { const a = j * Math.PI / 6, q = [Math.cos(a), 0.6 * Math.sin(a), 0.8 * Math.sin(a)]; return P.v([ball[0] + 0.2 * q[0], mix(0, ball[1], i) + 0.2 * q[1], mix(0, ball[2], i) + 0.2 * q[2]], q, [0, 0], 0.8); });
  }
  dark(P, hp, beside ?? hp + o.rowGap, half, o, { slit: [2.4, o.pitch + 0.5] });
}

/** The short link at the clasp: a notch for the last plate at its first end, a tongue between two corner cut-outs at its other. The clasp's
 *  pin lies at (0, pinAt[0], pinAt[1]) in the frame returned with it. */
export function drawStub(sheets, stub, turn, seed, o = BRACELET) {
  const t = LINK.stubTilt * Math.PI / 180, F = frame(stub.at, stub.heading - t, turn), pinAt = [stub.length * Math.cos(t), stub.length * Math.sin(t)], y0 = stub.y0, y1 = pinAt[0] + LINK.stubPast, yc = pinAt[0] - LINK.stubCut;
  const hb = bandHalf(stub.s, o), m = (y0 + y1) / 2, P = new Piece(sheets, 'steel', F, { seed, arch: (x, y) => LINK.archAlong * ((y - m) / ((y1 - y0) / 2)) ** 2 }), e = LINK.edge, hT = LINK.tongue;
  const A = notch(-1, o.pitch / 2 - o.bridge / 2, plateHalf(stub.s - o.pitch / 2, o) + o.rowGap), q = [0, 1, 2, 3, 4].map(k => k * Math.PI / 8), rc = 0.2, rf = 0.2;
  const outer = q.map(a => yc - rc + (rc - e) * Math.sin(a)), hollow = q.map(a => yc + rf - (rf + e) * Math.cos(a)), brk = yc - e;
  const C = bandCorners(y0, y1, o), rows = profile([C[0], [y1, -o.down, 0.6], [y1, o.up, 0.5], C[4], C[5]], [...A.ys, ...outer, ...hollow]);
  const xo = (y) => (y <= outer[0] ? hb - e : hb - rc + (rc - e) * Math.cos(Math.asin(Math.min(1, (y - outer[0]) / (rc - e))))), xt = (y) => (y >= hollow[4] ? hT - e : hT + rf - (rf + e) * Math.sin(Math.acos(Math.min(1, (yc + rf - y) / (rf + e)))));
  const near = 1e-6, legs = part(rows, p => A.inside(p.y));
  for (const w of [1, -1]) P.skin(legs, p => w * A.x(p.y), p => w * xo(p.y), 3);
  for (const up of [true, false]) P.skin(rows.filter(p => p.y >= A.last - near && p.y <= brk + near && (p.z > 0) === up), p => -xo(p.y), p => xo(p.y), 8);
  const tip = part(rows, p => p.y >= brk - near); P.skin(tip, p => -xt(p.y), p => xt(p.y), 8);
  cutNotch(P, rows, A, 8);
  const body = part(rows, p => p.y <= brk + near);
  for (const w of [1, -1]) {
    const S = P.roll(body.map(p => { const a = p.y <= outer[0] ? 0 : Math.asin(Math.min(1, (p.y - outer[0]) / (rc - e))); return { ...p, x: w * xo(p.y), m: [w * Math.cos(a), Math.sin(a)] }; }), e), flat = body.map(p => p.y <= outer[0] + near), a = flat.indexOf(true), b = flat.lastIndexOf(true);
    P.wall(S.slice(a, b + 1), [w, 0], () => w * hb, [[0, 0, LINK.ringR]]); P.pin(w, () => hb, 0, 0);
    P.ruled(S.slice(0, a + 1), S.slice(b).reverse(), () => 0.8);
    const flatEdge = (p) => P.roll([w * (hb - rc), w * (hT + rf)].map(x => ({ ...p, x, m: [0, 1] })), e); P.ruled(flatEdge(body[0]), flatEdge(body.at(-1)), () => 0.6);
    const T = P.roll(tip.map(p => { const c = p.y >= hollow[4] ? 0 : Math.acos(Math.min(1, (yc + rf - p.y) / (rf + e))); return { ...p, x: w * xt(p.y), m: p.y >= hollow[4] ? [w, 0] : [w * Math.sin(c), Math.cos(c)] }; }), e), ft = tip.map(p => p.y >= hollow[4] - near), c = ft.indexOf(true), d = ft.lastIndexOf(true);
    P.wall(T.slice(c, d + 1), [w, 0], () => w * hT, [], 0.8); P.ruled(T.slice(0, c + 1), T.slice(d).reverse(), () => 0.6);
  }
  P.block('gap', [-A.N - 0.1, A.N + 0.1], [0.45, A.root + 0.12], [-0.5, 0.7]);
  return { frame: F, pinAt, y0, y1, corners: [C[0], [y1, -o.down, 0.6], [y1, o.up, 0.5], C[4], C[5]] };
}
