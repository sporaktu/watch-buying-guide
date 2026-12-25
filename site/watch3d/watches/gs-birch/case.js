// The case of the White Birch: mid-case with its four lugs, the crown, and the dark inside. Millimetres; shared sizes are
// dims.js's. The front crystal is bezel.js's.
//
// The four quarters are mirror images, so one is worked out (x > 0, y > 0) and turned over; the two on the crown's side have
// a round pocket cut into them. Its long faces hang on edge lines, [x, z] at a height y: from the back up they are the
// polished bevel, the upright brushed flank, the polished facet, the brushed top, and beside the end link one more polished
// facet that falls inwards. Two planes end every lug, the five-cornered end face and the cut under it, and each edge line is
// followed to the plane that stops it. Between a brushed and a polished face stands a bright line EDGE wide.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE as T, lathe, merge, flatRing, rng } from '../../kit/geo.js';
import { D, halfX, flankTop, flankUnder, ridgeX, ridgeZ, curve, lugTipY } from './dims.js';
import { GS, raisedMark } from '../gs-lake-suwa/emblem.js';

const IN = D.lugGap / 2;
const EDGE = 0.045;        // [R] bright line along the long edges
const LIFT = 0.025;        // [E] the end faces stand this far out of their softened rims
const SOFT = 0.05;         // [E] width of those rims

// NOT IN DIMS: read off the maker's front, three-quarter and back pictures of the SLGB009 with their solved cameras; about 0.1
const WALL = 19.47;        // [R] the polished round wall under the bezel, between the lugs at 12 and 6...
const WALL_Z0 = 5.45, WALL_Z1 = 6.75;   // [R] ...from here to here
const CUT = 18.65;         // [R] below it the case is cut back to this, in shadow
const STRIP_R = 19.43;     // [R] at 3 and 9 the polished facet ends on this circle, and a narrow brushed ring runs in under the bezel
const STRIP_Z = 6.72, TOP_Z = 6.83;     // [R] its outer edge, and the height that ring and the lugs' tops level off at
const LEDGE = 19.24;       // [E] the wall's narrow polished top shows this far in...
const NECK = 18.95;        // [E] ...then the dark groove under the bezel, cut in to here
const SEAT = 18.56, SEAT_Z = -0.92;     // [R] the round opening for the screwed back and the height of its edge
const PAD_Z = -2.6;        // [R] the lugs' flat feet, lower than the back crystal
const POCKET_R = 3.7, POCKET_X = 19.45; // [R] round pocket behind the crown: radius and floor
const HOLLOW_Z = 5.6;      // [E] front end of the hollow for the movement, behind the dial

const mix = (a, b, t) => a + (b - a) * t;
const mix2 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const softMin = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k / 4; };
const towards = (p, q, d) => mix2(p, q, d / Math.hypot(q[0] - p[0], q[1] - p[1]));
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const run = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
/** The root of a rising f between a and b. */
const solve = (f, a, b) => { for (let k = 0; k < 44; k++) { const m = (a + b) / 2; if (f(m) < 0) a = m; else b = m; } return (a + b) / 2; };

// ---- the edge lines ----

const RIDGE_Y = 8.6;       // [R] the ridge leaves the circle under the bezel here, and the lug's top begins
const ridgeOut = curve([[8.6, 17.42], [9.2, 17.27], [9.85, 17.05], [11.2, ridgeX(11.2)], [12.5, ridgeX(12.5)], [13.6, ridgeX(13.6)]]);   // NOT IN DIMS up to 11
const rx = (y) => { const a = Math.abs(y); return a < RIDGE_Y ? Math.sqrt(STRIP_R ** 2 - a * a) : a < 12.5 ? ridgeOut(a) : ridgeX(a); };
const rz = (y) => softMin(ridgeZ(y), STRIP_Z, 0.08);
// NOT IN DIMS: across a lug its brushed top rises inwards, by this much a millimetre
const riseT = curve([[8.6, 0.6], [10.5, 0.8], [19, 0.8], [20.5, 0.71], [22, 0.6], [23, 0.45]]);
const topZ = (x, y) => softMin(rz(y) + riseT(Math.max(RIDGE_Y, Math.abs(y))) * (rx(y) - x), TOP_Z, 0.2);
// NOT IN DIMS: the line between that top and the polished facet beside the end link, and the facet's fall towards the link
const wedgeT = curve([[14.6, 12.72], [16.9, 12.24], [18.75, 11.83], [20.6, 11.41], [22.6, 11]]);
const WEDGE_END = 22.6, WEDGE = 0.42;
const wedgeX = (y) => (y >= WEDGE_END ? IN : Math.max(IN, wedgeT(y)));
const wedgeZ = (x, y) => topZ(wedgeX(y), y) - WEDGE * (wedgeX(y) - x);
// NOT IN DIMS: the underside. The flank's foot runs a little higher between the crown and the lug than dims' line has it.
// The polished bevel under it ends at a crease, and the crease lies on a surface turned about the watch's axis (height at a
// distance r) that falls from the edge of the round opening to the lugs' flat feet
const footUp = curve([[0, 0], [6, 0.05], [10, 0.15], [13, 0.17], [16, 0.14], [18.5, 0.04], [20.2, 0]]);
const creaseT = curve([[0, 18.62], [2.5, 18.45], [5, 17.95], [7.5, 17.2], [10, 16.42], [12.5, 15.57], [15, 14.76], [17.5, 13.99], [20.3, 13.21]]);
const turnedT = (r) => { const d = r - SEAT; return SEAT_Z - 0.32 * d - (d < 0 ? 0.2 * d : 0.1 * (1 - Math.exp(-2 * d))); };
const PAD_R = solve((r) => PAD_Z - turnedT(r), 22, 24);
const slope = (x, y) => turnedT(Math.hypot(x, y)), soleZ = (x, y) => Math.max(slope(x, y), PAD_Z);
const crease = (y) => { const x = creaseT(Math.abs(y)); return [x, soleZ(x, y)]; };
const under = (y) => flankUnder(y) + footUp(Math.min(20.2, Math.abs(y)));

const hi = (y) => [halfX(y), flankTop(y)], lo = (y) => [halfX(y), under(y)], ridge = (y) => [rx(y), rz(y)];
const L = {
  flankHi: (y) => [halfX(y), flankTop(y) - EDGE], flankLo: (y) => [halfX(y), under(y) + EDGE],
  facetLo: (y) => towards(hi(y), ridge(y), EDGE), facetHi: (y) => towards(ridge(y), hi(y), EDGE * 0.6),
  topOut: (y) => { const x = rx(y) - EDGE * 0.6; return [x, topZ(x, y)]; },
  bevelOut: (y) => towards(lo(y), crease(y), EDGE), crease,
};

// ---- the two planes that end a lug ----

function endPlanes(tipY) {
  const { a, b, c, d, e, f } = Object.fromEntries(Object.entries(D.lugEnd).map(([k, p]) => [k, [p[0], p[1] + tipY - D.lugEnd.e[1], p[2]]]));
  // the end face runs through its foot d-e and leans so that a, b and c lie nearest to it; the cut runs through d, e and f
  const n = [e[1] - d[1], d[0] - e[0], 0];
  let up = 0, down = 0;
  for (const p of [a, b, c]) { const q = sub(p, e); up -= q[2] * (n[0] * q[0] + n[1] * q[1]); down += q[2] * q[2]; }
  const end = unit([n[0], n[1], up / down]);
  let cut = unit(cross(sub(d, e), sub(f, e))); if (cut[2] > 0) cut = cut.map(v => -v);
  const plane = (m) => ({ n: m, out: (p) => dot(m, p) - dot(m, e) });
  return { end: plane(end), cut: plane(cut), footZ: e[2] };
}
/** y at which an edge line runs into a plane. */
const stopAt = (line, plane) => solve((y) => { const [x, z] = line(y); return plane.out([x, y, z]); }, 18.5, 25);

// ---- sheets ----

const STRAIGHT = 18, BEGIN = 5;   // rows lie square across the lug between these; before and after they lean to where each line starts and ends
const ROWS = [...run(0, BEGIN, 20), ...run(BEGIN, STRAIGHT, 64).slice(1), ...run(STRAIGHT, STRAIGHT + 1, 12).slice(1)];
const yAt = (u, s, e) => (u <= BEGIN ? mix(s, BEGIN, u / BEGIN) : u <= STRAIGHT ? u : mix(STRAIGHT, e, u - STRAIGHT));
const FOOT = 7 / 12;        // on the underside the row at STRAIGHT + FOOT is the edge of the lug's flat foot
const yFoot = (u, s, m, e) => (u <= STRAIGHT ? yAt(u, s, e) : u - STRAIGHT <= FOOT ? mix(STRAIGHT, m, (u - STRAIGHT) / FOOT) : mix(m, e, (u - STRAIGHT - FOOT) / (1 - FOOT)));

/** The straight surface between two edge lines, facing right going from A to B with 12 o'clock ahead. Its slope along the case is taken over `even` mm each way, so that a long
 *  mirror carries a reflection without ripples. */
const ruled = (A, B, even = 0.7) => ({
  at: (y, f) => { const [x, z] = mix2(A(y), B(y), f); return [x, y, z]; },
  n: (y, f) => {
    const p = mix2(A(y + even), B(y + even), f), q = mix2(A(y - even), B(y - even), f), a = A(y), b = B(y);
    return unit(cross([p[0] - q[0], 2 * even, p[1] - q[1]], [b[0] - a[0], 0, b[1] - a[1]]));
  },
});
/** A surface given by its height; f is x itself. */
const height = (h, side, even = 0.5) => ({
  at: (y, x) => [x, y, h(x, y)],
  n: (y, x) => unit([-side * (h(x + 0.1, y) - h(x - 0.1, y)) / 0.2, -side * (h(x, y + even) - h(x, y - even)) / (2 * even), side]),
});

/** Triangles over a grid of [y, f] on a surface, turned the way its normals point. */
function sheet(grid, surface, flip = 1) {
  const w = grid[0].length, P = [], N = [], I = [];
  for (const row of grid) for (const [y, f] of row) { P.push(surface.at(y, f)); N.push(surface.n(y, f).map(v => v * flip)); }
  for (let i = 0; i + 1 < grid.length; i++) for (let j = 0; j + 1 < w; j++) {
    const a = i * w + j, b = a + 1, c = a + w, d = c + 1;
    tri(P, N, I, a, b, d); tri(P, N, I, a, d, c);
  }
  return { P, N, I };
}
function tri(P, N, I, a, b, c) {
  const f = cross(sub(P[b], P[a]), sub(P[c], P[a]));
  if (dot(f, f) < 1e-14) return;
  if (dot(f, N[a]) + dot(f, N[b]) + dot(f, N[c]) > 0) I.push(a, b, c); else I.push(a, c, b);
}
/** The same with every point and normal written out: rows of [point, normal]. */
const quads = (rows) => {
  const g = sheet(rows.map((r, i) => r.map((_, j) => [i, j])), { at: (i, j) => rows[i][j][0], n: (i, j) => rows[i][j][1] });
  return g;
};

/** Triangles in a plane chart: loop (and holes) of [a, b]; `lift` puts a chart point in space, `normal` its normal there. */
function patch(loop, holes, lift, normal) {
  const v2 = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), pts = [loop, ...holes].flat(), P = pts.map(lift), N = pts.map(normal), I = [];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(loop), holes.map(v2))) tri(P, N, I, a, b, c);
  return { P, N, I };
}

/** A flat polished face with a softened rim: the rim is the given loop, the face stands LIFT in front of it. */
function face(loop, n) {
  const m = [0, 1, 2].map(c => loop.reduce((s, p) => s + p[c], 0) / loop.length), k = loop.length, P = [], N = [], I = [];
  const inward = loop.map((p, i) => { let e = cross(n, unit(sub(loop[(i + 1) % k], p))); if (dot(e, sub(m, p)) < 0) e = e.map(v => -v); return e; });
  const top = loop.map((p, i) => {                                    // where the two neighbouring edges, moved in, cross
    const a = inward[(i + k - 1) % k], b = inward[i], s = SOFT / Math.max(0.3, 1 + dot(a, b));
    return p.map((v, c) => v + (a[c] + b[c]) * s + n[c] * LIFT);
  });
  const add = (a, b, c, na, nb, nc) => { const at = P.length; P.push(a, b, c); N.push(na, nb, nc); tri(P, N, I, at, at + 1, at + 2); };
  for (let i = 0; i < k; i++) {
    const j = (i + 1) % k, side = unit(n.map((v, c) => 0.75 * v - 0.66 * inward[i][c]));
    if (i > 0 && j > 0) add(top[0], top[i], top[j], n, n, n);
    add(loop[i], loop[j], top[j], side, side, n); add(loop[i], top[j], top[i], side, n, n);
  }
  return { P, N, I };
}

/** A profile of [r, z] turned from 12 o'clock towards 3 over `angle`; `sign` 1 has the metal on the left going along it. */
function turned(profile, angle, n, sign = 1) {
  const out = [];
  for (let k = 0; k + 1 < profile.length; k++) {
    const [p, q] = [profile[k], profile[k + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nr = sign * (q[1] - p[1]) / l, nz = -sign * (q[0] - p[0]) / l;
    out.push(quads(run(0, angle, n).map(a => [p, q].map(([r, z]) => [[r * Math.sin(a), r * Math.cos(a), z], [nr * Math.sin(a), nr * Math.cos(a), nz]]))));
  }
  return out;
}

// ---- one quarter of the case ----

function quarter(pocket, planes) {
  const { end, cut } = planes, G = { brushed: [], polished: [], edges: [], satin: [], dark: [] };
  const isLow = (k) => /flankLo|bevelOut|crease/.test(k);
  const E = Object.fromEntries(Object.entries(L).map(([k, line]) => [k, stopAt(line, isLow(k) ? cut : end)]));
  const point = (k, y = E[k]) => { const [x, z] = L[k](y); return [x, y, z]; };

  // Where the pocket behind the crown lets each line begin.
  const outside = (y, z) => Math.hypot(y, z - D.crownZ) - POCKET_R;
  const start = (line) => (pocket ? solve((y) => outside(y, line(y)[1]), 0, BEGIN) : 0);
  const S0 = Object.fromEntries(Object.entries(L).map(([k, line]) => [k, /flank|facetLo|bevelOut/.test(k) ? start(line) : 0]));
  /** How far in from its outer edge a sloping face is eaten by the pocket at y: down to the floor, or to the round wall. */
  const eaten = (A, B) => (y) => {
    if (!pocket || outside(y, A(y)[1]) >= 0) return 0;
    const out = (f) => { const [x, z] = mix2(A(y), B(y), f); return Math.max(POCKET_X - x, outside(y, z)); };
    return out(1) < 0 ? 1 : solve(out, 0, 1);
  };
  /** Rows for a face beside the pocket: first those across the bitten part, then the shared ones. */
  const bitten = (s) => [...(pocket ? run(0, s, 30).slice(0, -1).map(y => [y]) : []), ...ROWS.map(u => [u, true])];
  /** A bright edge between two faces: a touch round, its normal goes over from the one face's to the other's, so that it finds a light from nearly anywhere. */
  const strip = (a, b, na, nb, from = S0[a], to = S0[b], rows = ROWS.map(u => [u, true])) => {
    const A = L[a], B = L[b], n = 3;
    return quads(rows.map(([u, shared]) => run(0, 1, n).map(f => {
      const p = shared ? yAt(u, from, E[a]) : u, q = shared ? yAt(u, to, E[b]) : u, [x0, z0] = A(p), [x1, z1] = B(q), u0 = na(p), u1 = nb(q);
      return [mix3([x0, p, z0], [x1, q, z1], f), unit(mix3(u0, u1, 0.12 + 0.76 * f))];
    })));
  };
  const sloping = (a, b, n, turn = 1, knee = 0) => {
    const s = ruled(L[a], L[b]), bite = eaten(L[a], L[b]), s0 = S0[a];
    const ends = run(0, 1, n).map(f => stopAt((y) => mix2(L[a](y), L[b](y), f), isLow(a) ? cut : end));
    return sheet(bitten(s0).map(([u, shared]) => ends.map((e, j) => { const y = !shared ? u : knee ? yFoot(u, s0, mix(mix(STRAIGHT, e, FOOT), knee, j / n), e) : yAt(u, s0, e); return [y, mix(shared ? 0 : bite(y), 1, j / n)]; })), s, turn);
  };

  // The brushed flank up to where the drilled hole begins, then the rest of it round the hole.
  const flank = ruled(L.flankLo, L.flankHi), UP = 16, last = ROWS.filter(u => u >= STRAIGHT);
  const from = run(0, 1, UP).map(f => start((y) => mix2(L.flankLo(y), L.flankHi(y), f)));
  G.brushed.push(sheet(ROWS.filter(u => u <= STRAIGHT).map(u => from.map((s, j) => [yAt(u, s, 0), j / UP])), flank));
  const footY = stopAt((y) => [halfX(y), planes.footZ], end), foot = [halfX(footY), footY, planes.footZ];
  const hole = run(0, TAU, 40).slice(0, -1).map(a => [D.holeY + D.holeR * Math.cos(a), D.holeZ + D.holeR * Math.sin(a)]);
  const yz = (k) => last.map(u => { const y = yAt(u, 0, E[k]); return [y, L[k](y)[1]]; });
  const seam = run(L.flankHi(STRAIGHT)[1], L.flankLo(STRAIGHT)[1], UP).slice(1, -1).map(z => [STRAIGHT, z]);
  const lean = (y) => unit([1, -(halfX(y + 0.7) - halfX(y - 0.7)) / 1.4, 0]);
  G.brushed.push(patch([...yz('flankLo'), [foot[1], foot[2]], ...yz('flankHi').reverse(), ...seam], [hole], ([y, z]) => [halfX(y), y, z], ([y]) => lean(y)));

  // The polished facet over it and the bevel under it, with their bright edges.
  const facet = ruled(L.facetLo, L.facetHi), bevel = ruled(L.bevelOut, L.crease), facetN = (f) => (y) => facet.n(y, f), bevelN = (y) => bevel.n(y, 0).map(v => -v);
  G.edges.push(strip('flankHi', 'facetLo', lean, facetN(0)), strip('bevelOut', 'flankLo', bevelN, lean));
  G.polished.push(sloping('facetLo', 'facetHi', 6));
  const footAt = (line) => solve((y) => Math.hypot(line(y), y) - PAD_R, STRAIGHT, 23);
  G.polished.push(sloping('bevelOut', 'crease', 6, -1, footAt((y) => crease(y)[0])));

  // The brushed top, from under the bezel or the inner facet's edge out to the ridge.
  const COLS = 12, topX = (y, f) => mix(Math.max(y > 13 ? wedgeX(y) : 0, Math.sqrt(Math.max(0, NECK * NECK - y * y))), L.topOut(y)[0], f);
  const topEnd = run(0, 1, COLS).map(f => stopAt((y) => { const x = topX(y, f); return [x, topZ(x, y)]; }, end));
  const topY = bitten(S0.facetLo).map(([u, shared]) => topEnd.map((e) => (shared ? yAt(u, S0.facetLo, e) : u)));
  const top = height(topZ, 1);
  G.brushed.push(sheet(topY.map(r => r.map((y, j) => [y, topX(y, j / COLS)])), top));
  G.edges.push(strip('facetHi', 'topOut', facetN(1), (y) => top.n(y, L.topOut(y)[0]), S0.facetLo, S0.facetLo, bitten(S0.facetLo)));

  // The polished facet beside the end link; it starts inside the wall under the bezel.
  const WEDGES = [...run(0, 0.25, 20), ...run(0.25, 1, 24).slice(1)];
  const wedgeFrom = (f) => { let y = 15; for (let k = 0; k < 30; k++) y = Math.sqrt((WALL - 0.06) ** 2 - mix(IN, wedgeX(y), f) ** 2); return y; };
  G.polished.push(sheet(WEDGES.map(t => run(0, 1, 4).map(f => { const y = mix(wedgeFrom(f), WEDGE_END, t); return [y, mix(IN, wedgeX(y), f)]; })), height(wedgeZ, 1, 0.8)));

  // The turned underside of the lug, from the back's round opening out to the bevel.
  const SOLES = 8, inX = (y) => Math.max(IN, Math.sqrt(Math.max(0, SEAT * SEAT - y * y)));
  const soleX = (y, f) => mix(inX(y), Math.max(inX(y), crease(y)[0]), f);
  const soleEnd = run(0, 1, SOLES).map(f => stopAt((y) => { const x = soleX(y, f); return [x, soleZ(x, y)]; }, cut));
  const soleFoot = run(0, 1, SOLES).map(f => footAt((y) => soleX(y, f))), soleRows = (rows) => rows.map(u => soleEnd.map((e, j) => { const y = yFoot(u, 0, soleFoot[j], e); return [y, soleX(y, j / SOLES)]; }));
  const cone = { at: (y, x) => [x, y, slope(x, y)], n: (y, x) => { const q = Math.hypot(x, y), g = (turnedT(q + 0.01) - turnedT(q - 0.01)) / 0.02; return unit([g * x / q, g * y / q, -1]); } };
  const knee = STRAIGHT + FOOT + 1e-6;
  G.polished.push(sheet(soleRows(ROWS.filter(u => u < knee)), cone), sheet(soleRows(ROWS.filter(u => u > knee - 1e-4)), height(() => PAD_Z, -1)));

  // The two end faces.
  const topRow = topEnd.map((y, j) => { const x = topX(y, j / COLS); return [x, y, topZ(x, y)]; }), soleRow = soleEnd.map((y, j) => { const x = soleX(y, j / SOLES); return [x, y, soleZ(x, y)]; });
  const tip = [IN, stopAt(() => [IN, planes.footZ], end), planes.footZ];
  G.polished.push(face([tip, foot, point('flankHi'), point('facetLo'), point('facetHi'), ...[...topRow].reverse()], end.n),
    face([tip, foot, point('flankLo'), point('bevelOut'), point('crease'), ...[...soleRow].reverse().slice(1)], cut.n));

  // The lug's upright inner face. Its upper edge goes through the very points of the faces it meets, or slivers would show.
  const seatY = Math.sqrt(SEAT ** 2 - IN ** 2), inner = [];
  for (const u of ROWS) { const y = yFoot(u, 0, soleFoot[0], soleEnd[0]); if (y > seatY + 0.02) inner.push([y, soleZ(IN, y)]); }
  const upper = [];
  for (const t of WEDGES) { const y = mix(wedgeFrom(0), WEDGE_END, t); upper.push([y, wedgeZ(IN, y)]); }
  for (const u of last) { const y = yAt(u, 0, topEnd[0]); if (y > WEDGE_END + 0.02) upper.push([y, topZ(IN, y)]); }
  G.satin.push(patch([[seatY, upper[0][1]], [seatY, soleZ(IN, seatY)], ...inner, [tip[1], tip[2]], ...upper.reverse()], [hole], ([y, z]) => [IN, y, z], () => [-1, 0, 0]));
  const ring = [...hole, hole[0]], bore = (y, z) => unit([0, D.holeY - y, D.holeZ - z]);
  G.dark.push(quads(ring.map(([y, z]) => [[[IN, y, z], bore(y, z)], [[halfX(y), y, z], bore(y, z)]])), patch(hole, [], ([y, z]) => [12.3, y, z], () => [1, 0, 0]));

  // The wall under the bezel at 12, the shadowed cut-back below it, and the groove behind the bezel's foot.
  const over = (a) => { const x = WALL * Math.sin(a), y = WALL * Math.cos(a); return x < wedgeX(y) ? wedgeZ(x, y) : topZ(x, y); };
  const span = solve((a) => over(a) - WALL_Z1, 0.6, 0.72) + 0.008, back = Math.asin(IN / CUT) + 0.01;
  G.polished.push(...turned([[WALL - 0.05, WALL_Z0], [WALL - 0.015, WALL_Z0 + 0.015], [WALL, WALL_Z0 + 0.05], [WALL, WALL_Z1 - 0.03], [WALL - 0.03, WALL_Z1], [LEDGE, WALL_Z1]], span, 40));
  G.dark.push(...turned([[CUT, WALL_Z0], [WALL - 0.05, WALL_Z0]], span, 24), ...turned([[SEAT, 0], [CUT, 0], [CUT, WALL_Z0]], back, 24), ...turned([[LEDGE, WALL_Z1], [NECK, WALL_Z1]], span, 24),
    ...turned([[NECK, HOLLOW_Z], [NECK, D.bezelZ0 + 0.1]], TAU / 4, 60), ...turned([[NECK - 0.05, D.bezelZ0 + 0.1], [NECK - 0.05, HOLLOW_Z + 0.02], [0.01, HOLLOW_Z + 0.02]], TAU / 4, 60));

  // The round opening for the back: its wall, the shelf, the hollow for the movement and the floor behind the dial.
  const mouth = run(0, seatY, 38).map(y => { const x = Math.sqrt(SEAT ** 2 - y * y); return [[x, y, SEAT_Z], x, y]; });
  G.dark.push(quads(mouth.map(([p, x, y]) => [[p, [-x / SEAT, -y / SEAT, 0]], [[x, y, 0.4], [-x / SEAT, -y / SEAT, 0]]])),
    ...turned([[SEAT, 0], [SEAT, 0.4]], back, 24, -1),
    ...turned([[SEAT, 0.4], [D.holderR + 0.05, 0.4], [D.holderR + 0.05, HOLLOW_Z], [0.01, HOLLOW_Z]], TAU / 4, 48, -1));

  if (pocket) {
    // The pocket: its round polished wall where the case stands outside the floor, and the floor in shadow.
    const reach = (y, z) => (z > flankTop(y) ? line(hi(y), ridge(y), z) : z < under(y) ? line(lo(y), crease(y), z) : halfX(y));
    const line = (a, b, z) => mix(a[0], b[0], (z - a[1]) / (b[1] - a[1]));
    const at = (a) => [POCKET_R * Math.cos(a), D.crownZ + POCKET_R * Math.sin(a)], deep = (a) => reach(...at(a)) - POCKET_X;
    const a0 = -solve((a) => -deep(-a), 0, 1.5), a1 = solve((a) => -deep(a), 0, 1.5);
    G.edges.push(quads(run(a0, a1, 48).map(a => { const [y, z] = at(a), n = [0, -Math.cos(a), -Math.sin(a)]; return [[[POCKET_X, y, z], n], [[Math.max(POCKET_X, reach(y, z)), y, z], n]]; })));
    const high = (y, A, B) => { const p = A(y), q = B(y); return mix(p[1], q[1], (p[0] - POCKET_X) / (p[0] - q[0])); };
    G.dark.push(quads(run(0, POCKET_R, 40).map(y => { const c = Math.sqrt(Math.max(0, POCKET_R ** 2 - y * y)); return [Math.max(D.crownZ - c, high(y, lo, crease)), Math.min(D.crownZ + c, high(y, hi, ridge))].map(z => [[POCKET_X, y, z], [1, 0, 0]]); })));
  }
  return G;
}

/** Collect the quarters' pieces into one geometry, turned over where asked. Texture runs over the watch without a break. */
function gather(pieces, uv) {
  const P = [], N = [], U = [], I = [];
  for (const { g, sx, sy } of pieces) {
    const base = P.length / 3, odd = sx * sy < 0;
    g.P.forEach((p, i) => { const q = [sx * p[0], sy * p[1], p[2]], n = [sx * g.N[i][0], sy * g.N[i][1], g.N[i][2]]; P.push(...q); N.push(...n); U.push(...uv(q, n)); });
    for (let k = 0; k < g.I.length; k += 3) I.push(base + g.I[k], base + g.I[k + (odd ? 2 : 1)], base + g.I[k + (odd ? 1 : 2)]);
  }
  return geometry(P, N, U, I);
}
function geometry(P, N, U, I) {
  const g = new THREE.BufferGeometry(), put = (name, l, n) => g.setAttribute(name, new THREE.Float32BufferAttribute(l, n));
  put('position', P, 3); put('normal', N, 3); put('uv', U, 2); g.setIndex(I);
  return g;
}
function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

// ---- the crown ----

const TEETH = 24;                       // NOT IN DIMS [R]: 15 degrees apart, sixteen of them measured on the three-quarter picture
const PHASE = 0.185;                    // [R] and where they stand
const CREST = 0.07, VALLEY = 0.05;      // [E] the teeth are sharp: width of a crest and of the floor between two
const X0 = 19.8, X1 = 22.85;            // NOT IN DIMS [R]: ends of the floors between the teeth; the crests end CONE nearer the middle
const CONE = 0.3;                       // [R] so both ends of every tooth are cut to a point
const RIM_R = 2.94, RIM_X = 23.33;      // NOT IN DIMS [R]: the smooth rounded rim, its radius and its top (dims' 23.75 is 0.3 too far out)
const GROUND_X = 23.1, MARK_X = 23.45;  // NOT IN DIMS [R]: the grained ground sunk in it, and the flat tops of the raised letters
const LETTERS = 3.85;                   // [R] width of the GS

/** Built along +Z, z being the distance from the middle of the watch, then laid along +X with the letters' tops to the dial. */
function crown(M, S) {
  const R = D.crownR, r0 = D.crownRootR, step = TAU / TEETH, P = [], N = [], U = [], I = [], pts = [];
  for (let k = 0; k < TEETH; k++) for (const [w, r] of [[-CREST / 2, R], [CREST / 2, R], [step * r0 / 2 - VALLEY / 2, r0], [step * r0 / 2 + VALLEY / 2, r0]]) pts.push([r, PHASE + k * step + w / r]);
  const quad = (a, b, c, d, n) => { const i = P.length / 3; for (const p of [a, b, c, d]) { P.push(...p); U.push(0, 0); } for (const v of n) N.push(...v); I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const k = CONE / (R - r0), back = (r) => X0 + k * (r - r0), front = (r) => X1 - k * (r - r0), r1 = RIM_R - 0.04;
  const xyz = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z], cone = (a, s) => unit([k * Math.cos(a), k * Math.sin(a), s]);
  pts.forEach(([ra, a], i) => {
    const [rb, b0] = pts[(i + 1) % pts.length], b = b0 < a - 1 ? b0 + TAU : b0, land = i % 4 === 0;
    const A = xyz(ra, a, 0), B = xyz(rb, b, 0), f = unit([B[1] - A[1], A[0] - B[0], 0]), na = land ? [Math.cos(a), Math.sin(a), 0] : f, nb = land ? [Math.cos(b), Math.sin(b), 0] : f;
    quad(xyz(ra, a, back(ra)), xyz(rb, b, back(rb)), xyz(rb, b, front(rb)), xyz(ra, a, front(ra)), [na, nb, nb, na]);
    quad(xyz(ra, a, front(ra)), xyz(rb, b, front(rb)), xyz(r1, b, front(r1)), xyz(r1, a, front(r1)), [cone(a, 1), cone(b, 1), cone(b, 1), cone(a, 1)]);
    quad(xyz(r1, a, back(r1)), xyz(r1, b, back(r1)), xyz(rb, b, back(rb)), xyz(ra, a, back(ra)), [cone(a, -1), cone(b, -1), cone(b, -1), cone(a, -1)]);
  });
  // The cap: a short upright side, then a full round roll that falls to the sunk ground.
  const rim = RIM_R, face = D.crownFaceR, rm = (rim + face) / 2, rw = (rim - face) / 2, foot = GROUND_X + 0.02;
  const roll = run(0, Math.PI, 16).map(a => [rm + rw * Math.cos(a), foot + (RIM_X - foot) * Math.sin(a)]);
  const cap = lathe([[[rim, front(r1) - 0.06], [rim, foot]], roll, [[face, foot], [face, GROUND_X - 0.03]]], { segs: 128 });
  const neck = lathe([[[1.6, POCKET_X - 0.05], [1.6, X0]], [[1.6, X0], [2.95, back(r1) + 0.01]]], { segs: 48 });
  const letters = raisedMark(GS, { width: LETTERS, z0: GROUND_X - 0.02, z1: MARK_X, bevel: 0.13 }).flatMap(g => [g.top, g.edge]);
  for (const l of letters) if (!l.index) l.setIndex(Array.from({ length: l.attributes.position.count }, (_, i) => i));   // merge() wants all or none

  const ground = S.satin.clone();
  ground.name = 'crown ground'; ground.normalMap = grain(M.maxAniso || 1); ground.normalScale = new THREE.Vector2(0.5, 0.5);
  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(geometry(P, N, U, I), S.edge, 'crown teeth'), part(merge([cap, ...letters]), S.zaratsu, 'crown cap and letters'),
    part(flatRing(0, face + 0.02, GROUND_X, { segs: 96, tile: 3 }), ground, 'crown ground', { cast: false }), part(neck, M.gasket, 'crown stem'));
  // letters' right (+x) goes to 12 o'clock (+Y), their tops (+y) to the dial side (+Z), the axis (+z) to 3 o'clock (+X)
  g.matrixAutoUpdate = false;
  g.matrix.set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, D.crownZ, 0, 0, 0, 1);
  return { group: g, dispose() { ground.normalMap.dispose(); ground.dispose(); } };
}

/** [R] The ground's grain: soft uneven lumps like fine leather, 0.05 to 0.1 across, on both end-on pictures. */
function grain(aniso) {
  const n = 256, rand = rng(9), h = new Float32Array(n * n), px = new Uint8Array(n * n * 4), at = (x, y) => h[((y + n) % n) * n + (x + n) % n];
  for (let k = 0; k < 2600; k++) {
    const cx = rand() * n, cy = rand() * n, rx = 2.6 + 3.2 * rand(), ry = rx * (0.55 + 0.45 * rand()), a = rand() * Math.PI, c = Math.cos(a), s = Math.sin(a), up = rand() < 0.6 ? 1 : -0.8, R = Math.ceil(rx);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const u = (i * c + j * s) / rx, v = (j * c - i * s) / ry, q = 1 - u * u - v * v;
      if (q > 0) h[((Math.round(cy) + j + n) % n) * n + (Math.round(cx) + i + n) % n] += up * q * q;
    }
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const q = (y * n + x) * 4, v = unit([(at(x - 1, y) - at(x + 1, y)) * 0.55, (at(x, y - 1) - at(x, y + 1)) * 0.55, 1]);
    px[q] = 128 + 127 * v[0]; px[q + 1] = 128 + 127 * v[1]; px[q + 2] = 128 + 127 * v[2]; px[q + 3] = 255;
  }
  const t = new THREE.DataTexture(px, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}

export async function buildCase({ M, S, look, report }) {
  const group = new THREE.Group(), tipY = lugTipY(look?.cal), planes = endPlanes(tipY);
  group.name = 'case';
  const plain = quarter(false, planes), cut = quarter(true, planes);
  const all = (kind) => [[plain, -1, 1], [plain, -1, -1], [cut, 1, 1], [cut, 1, -1]].flatMap(([q, sx, sy]) => q[kind].map(g => ({ g, sx, sy })));
  // Hair on the flank and the ring at 3 and 9 runs from 12 to 6; on a lug's top along the lug, a little askew as pictured.
  const hair = ([x, y, z], n) => (Math.abs(n[0]) > 0.75 ? [y / T, z / T] : [y / T, Math.sign(x) * (Math.abs(x) + 0.3 * Math.max(0, Math.abs(y) - 8)) / T]);
  const flat = ([x, y]) => [y / T, x / T];
  const dark = M.gasket.clone(); dark.name = 'case inside'; dark.side = THREE.DoubleSide;
  const steel = part(gather(all('brushed'), hair), S.brushed, 'case brushed');
  const parts = [steel, part(gather(all('polished'), flat), S.zaratsu, 'case polish'), part(gather(all('edges'), flat), S.edge, 'case edges'),
    part(gather(all('satin'), ([, y, z]) => [y / T, z / T]), S.satin, 'lug inner faces'), part(gather(all('dark'), flat), dark, 'case inside', { cast: false })];
  const top = crown(M, S);
  group.add(...parts, top.group);

  const box = new THREE.Box3();
  for (const m of parts) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
  const long = box.max.y - box.min.y;
  if (!(Math.abs(long - 2 * tipY) < 0.12)) report?.warnings.push(`case: ${long.toFixed(2)} from lug tip to lug tip, should be ${2 * tipY}`);
  return { group, dispose() { top.dispose(); dark.dispose(); } };
}
