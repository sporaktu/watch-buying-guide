// The mid-case, its four lugs, the two crown guards, the crown and its tube.
//
// Everything brushed is one material and one closed skin, laid as patches that share their edges:
//   lugs     swept along lugTop(y) from the middle (9 o'clock side) or from the guard's scoop (3 o'clock side) to the tip:
//            flank, top, underside, inner face
//   guards   a side profile (sloping top, upright outer face, chamfer running in under the case) swept along the outer
//            face's own direction, from the scooped corner to the round recess the crown sits in
//   middle   the round wall between the lugs, the top under the bezel, a hollow collar down to the screwed back
// Every outer edge is eased by a hair of polished round (EASE): the photographs show crisp edges and no wide polished bevel.
// The crown is built along +Z and laid along +X: seen from 3 o'clock with the crystal up, its text runs left to right.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge, insetPoly, polyArea } from '../../kit/geo.js';
import { D, lugTop, lugSlope, lugUnder, flankX } from './dims.js';
import { longinesLetters } from './lettering.js';

// NOT IN DIMS: the crown guard. Cameras were fitted to three pictures (hydro-gallery-caseback, 2 px; hydro-gallery-dial,
// 9 px; z-side04, 2 px) and the guard's edges read through them; the plan also off front-black-2000.png, both guards
// averaged. dims.js has the scoop leaving the flank at y 9.2 and its corner at (22.5, 6.9).
const SCOOP = [[0, 9.9], [19.34, 8.29], [22.6, 6.92]];     // quadratic curve; the first x comes from flankX
const FACE_END = [23.3, 3.4];                              // the outer face's corner beside the crown
// How far the guard's top lies under lugTop, and its chamfer over lugUnder, at a distance in from the outer face's plane.
const DROP = [[0, 2.5], [0.29, 2.14], [0.56, 1.76], [1.07, 1.2], [1.63, 0.8], [2.28, 0.45], [2.8, 0.17], [3.22, 0]];
const RISE = [[0, 1.5], [0.43, 1.0], [1.07, 0.62], [1.9, 0.33], [2.6, 0.13], [3.22, 0]];
const BORE_R = 3.4;           // the recess round the crown, a cylinder about its axis: 3.3 to 3.45 fit its edge on the guard's top
const BORE_D = 2.93;          // the recess ends this far in from the outer face, x 20.6 at its corner
// NOT IN DIMS: the crown's axis. dims.js has 2.9; z-side04 gives 2.3 to 2.67 through its fitted camera. +-0.3
const CROWN_Z = 2.6;
const FLUTES = 16;            // NOT IN DIMS: from the angle between flutes, 21.5 to 25 degrees on three pictures; +-1
// NOT IN DIMS: the lug's end seen from the front is cut at a slant, its outer corner 0.5 short of the inner one.
const TIP_SLANT = 0.5;
// NOT IN DIMS: the case hollows down to the back's rim instead of ending flat (dark band round the back in the gallery
// picture and z-side04). Its height follows back.js's rim, which is measured at z -1.17, not at backEdgeZ.
const COLLAR = { r1: 20.15, r0: D.backR + 0.04, z: -0.93 };

const EASE = 0.08;
const SEAT_R = 20.15;         // the case's top under the bezel stands on a round wall here
const FLOOR_Z = 3.2;          // [contract] dark floor under the dial
const T = BRUSH_TILE;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Smooth monotone curve through [x, y] pairs. */
function through(table) {
  const n = table.length, X = table.map(p => p[0]), Y = table.map(p => p[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (x) => {
    if (x >= X[n - 1]) return Y[n - 1];
    let i = 0;
    while (i < n - 2 && x > X[i + 1]) i++;
    const h = X[i + 1] - X[i], t = Math.max(0, (x - X[i]) / h), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * Y[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}
const drop = through(DROP), rise = through(RISE);

/** A surface through rows of points, turned to face out(p). normal(i, j, p) replaces the computed normals. */
function sheet(rows, uv, out, normal = null) {
  const make = (flip) => gridGeo(rows.length, rows[0].length, (i, j, o) => { const p = rows[i][j]; o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; },
    (i, j, o) => { const t = uv(rows[i][j], i, j); o[0] = t[0]; o[1] = t[1]; }, { flip });
  let g = make(false), sum = 0;
  const P = g.attributes.position, N = g.attributes.normal, w = rows[0].length;
  for (let k = 0; k < P.count; k++) {
    const d = out([P.getX(k), P.getY(k), P.getZ(k)], (k / w) | 0, k % w);
    sum += d[0] * N.getX(k) + d[1] * N.getY(k) + d[2] * N.getZ(k);
  }
  if (sum < 0) { g.dispose(); g = make(true); }
  if (normal) {
    const Q = g.attributes.normal;
    for (let i = 0; i < rows.length; i++) for (let j = 0; j < w; j++) Q.setXYZ(i * w + j, ...unit(normal(i, j, rows[i][j])));
  }
  return g;
}

/** The small polished round between two edges: a and b are matching points, na and nb the normals of their surfaces. */
function ease(a, b, na, nb) {
  const N = 4, rows = a.map((p, i) => {
    const q = b[i], n = unit(mix(na(i), nb(i), 0.5)), w = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    return Array.from({ length: N + 1 }, (_, k) => { const t = k / N, up = 0.2 * w * 4 * t * (1 - t) * 0.9; return mix(p, q, t).map((v, c) => v + n[c] * up); });
  });
  const nor = (i, j) => mix(na(i), nb(i), j / N);
  return sheet(rows, (p) => [p[1] / T, p[2] / T], (p, i, j) => nor(i, j), nor);
}

// ------------------------------------------------------------------------------------------------ lugs
/** y of the stations from y0 to the tip, evenly spaced along the lug-top curve, which falls almost upright at its end. */
function stations(y0, step = 0.24) {
  const fine = 6000, len = [0], at = (i) => y0 + (D.lugTipY - y0) * i / fine;
  for (let i = 1; i <= fine; i++) len.push(len[i - 1] + Math.hypot(at(i) - at(i - 1), lugTop(at(i)) - lugTop(at(i - 1))));
  const total = len[fine], n = Math.ceil(total / step), out = [];
  for (let i = 0, k = 0; i <= n; i++) {
    const s = total * i / n;
    while (k < fine - 1 && len[k + 1] < s) k++;
    out.push({ y: i === n ? D.lugTipY : at(k + (s - len[k]) / (len[k + 1] - len[k])), s: s + y0 });
  }
  return out;
}
const planSlope = (y) => (y < 0.02 ? 0 : (flankX(y + 0.01) - flankX(y - 0.01)) / 0.02);

function lug(sx, sy, y0, satin, bright) {
  const st = stations(y0), last = st.length - 1, inX = D.lugGap / 2;
  const row = st.map(({ y, s }) => {
    const zt = lugTop(y), zu = lugUnder(y), h = zt - zu, e = Math.min(EASE, h * 0.3), m = planSlope(y), l = Math.hypot(1, m);
    return { y, s, zt, zu, e, x: flankX(y), out: [sx / l, -sy * m / l, 0], up: unit([0, -sy * lugSlope(y), 1]) };
  });
  const underN = (y) => unit([0, sy * (lugUnder(y + 0.01) - lugUnder(y - 0.01)) / 0.02, -1]);
  const P = (x, y, z) => [sx * x, sy * y, z], up = (i) => row[i].up, side = (i) => row[i].out, down = (i) => underN(row[i].y), inward = () => [-sx, 0, 0];
  const across = (a, b, n) => Array.from({ length: n + 1 }, (_, k) => a + (b - a) * k / n);

  // flank: grain along the case, upright but for a breath of crown, so that it does not mirror as one flat plate
  const NF = 10, flankN = (i, j) => { const o = row[i].out; return [o[0], o[1], 0.05 * (2 * j / NF - 1)]; };
  satin.push(sheet(row.map(r => across(r.zu + r.e, r.zt - r.e, NF).map(z => P(r.x, r.y, z))), (p, i) => [row[i].y / T, p[2] / T], () => [sx, 0, 0], flankN));
  // top: grain along the lug
  const inner = (R, y) => Math.max(inX + EASE, Math.sqrt(Math.max(0, R * R - y * y)));
  satin.push(sheet(row.map(r => across(inner(SEAT_R - 0.5, r.y), r.x - r.e, 6).map(x => P(x, r.y, r.zt))), (p, i) => [row[i].s / T, p[0] / T], () => [0, 0, 1], up));
  satin.push(sheet(row.map(r => across(inner(D.backR - 0.4, r.y), r.x - r.e, 6).map(x => P(x, r.y, r.zu))), (p) => [p[1] / T, p[0] / T], () => [0, 0, -1], down));
  bright.push(ease(row.map(r => P(r.x, r.y, r.zt - r.e)), row.map(r => P(r.x - r.e, r.y, r.zt)), side, up));
  bright.push(ease(row.map(r => P(r.x, r.y, r.zu + r.e)), row.map(r => P(r.x - r.e, r.y, r.zu)), side, down));
  // inner face, against the end link
  const from = row.findIndex(r => r.y > Math.sqrt(D.caseR * D.caseR - inX * inX) - 0.45), face = row.slice(from);
  satin.push(sheet(face.map(r => across(r.zu + r.e, r.zt - r.e, 6).map(z => P(inX, r.y, z))), (p) => [p[1] / T, p[2] / T], inward, inward));
  bright.push(ease(face.map(r => P(inX, r.y, r.zt - r.e)), face.map(r => P(inX + EASE, r.y, r.zt)), inward, (i) => up(i + from)));
  bright.push(ease(face.map(r => P(inX, r.y, r.zu + r.e)), face.map(r => P(inX + EASE, r.y, r.zu)), inward, (i) => down(i + from)));
  return row[last];
}

/** Lug ends cut at a slant: everything beyond the bezel leans back a little towards the outer corner. */
function slantTips(g) {
  const P = g.attributes.position, N = g.attributes.normal, x0 = D.lugGap / 2, w = D.lugTipX - x0;
  const f = (x, y) => TIP_SLANT * Math.max(0, (x - x0) / w) * smooth((y - 19.5) / (D.lugTipY - 19.5));
  for (let i = 0; i < P.count; i++) {
    const x = Math.abs(P.getX(i)), y = Math.abs(P.getY(i));
    if (y <= 19.5 || x <= x0) continue;
    const sx = Math.sign(P.getX(i)), sy = Math.sign(P.getY(i)), h = 1e-3, fx = (f(x + h, y) - f(x - h, y)) / (2 * h), fy = (f(x, y + h) - f(x, y - h)) / (2 * h);
    P.setY(i, sy * (y - f(x, y)));
    const ny = sy * N.getY(i) / (1 - fy), n = unit([sx * N.getX(i) + fx * ny, ny, N.getZ(i)]);
    N.setXYZ(i, sx * n[0], sy * n[1], n[2]);
  }
  return g;
}

// ------------------------------------------------------------------------------------------------ crown guards
const A = [flankX(SCOOP[0][1]), SCOOP[0][1]], C1 = SCOOP[1], B = SCOOP[2];
const RUN = unit([FACE_END[0] - B[0], FACE_END[1] - B[1]]), IN = [RUN[1], -RUN[0]];   // along the outer face, and into the case
const depth = (p) => (p[0] - B[0]) * IN[0] + (p[1] - B[1]) * IN[1];
const curve = (t) => { const u = 1 - t; return [0, 1].map(k => u * u * A[k] + 2 * u * t * C1[k] + t * t * B[k]); };
const curveOut = (t) => { const d = [0, 1].map(k => 2 * (1 - t) * (C1[k] - A[k]) + 2 * t * (B[k] - C1[k])); return unit([-d[1], d[0]]); };
const DEPTH_A = depth(A);
/** The scoop's parameter where it lies d in from the outer face. */
function scoopAt(d) { let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (depth(curve(m)) > d) a = m; else b = m; } return (a + b) / 2; }
const onLine = (d, y) => { const s = (y - B[1] - IN[1] * d) / RUN[1]; return [B[0] + IN[0] * d + RUN[0] * s, y]; };
const topZ = (d, y) => lugTop(y) - drop(d), lowZ = (d, y) => lugUnder(y) + rise(d);
const boreY = (z) => Math.sqrt(Math.max(0, BORE_R * BORE_R - (z - CROWN_Z) * (z - CROWN_Z)));
/** Where a line at depth d runs into the recess, on the guard's top or on its chamfer. */
function boreEnd(d, zAt) { let y = 2.5; for (let i = 0; i < 8; i++) y = boreY(zAt(d, y)); return y; }

function guard(sy, satin, bright) {
  const P = (p, z) => [p[0], sy * p[1], z], NC = 18;
  const outer = [EASE, 0.18, 0.32, 0.5, 0.72, 0.98, 1.28, 1.62, 2.0, 2.4, 2.7, BORE_D], innerTop = [BORE_D, DEPTH_A, 3.7, 4.3, 5.2], innerLow = [BORE_D, DEPTH_A, 3.8, 4.8, 5.8];
  // where a line starts: on the scoop, held back by the eased edge, or beside the lug's first station
  const start = (d) => { if (d >= DEPTH_A) return SCOOP[0][1]; const p = curve(scoopAt(d)), n = curveOut(scoopAt(d)); return p[1] - Math.min(0.3, EASE / Math.max(0.2, Math.abs(n[0] * RUN[0] + n[1] * RUN[1]))); };
  const line = (d, y0, y1, zAt, n) => Array.from({ length: n + 1 }, (_, k) => { const y = y0 + (y1 - y0) * k / n; return P(onLine(d, y), zAt(d, y)); });
  const uvRun = (ds) => { let l = 0; const V = ds.map((d, i) => (i ? l += Math.hypot(d - ds[i - 1], drop(d) - drop(ds[i - 1])) : 0)); return (p, i) => [(p[0] * RUN[0] + Math.abs(p[1]) * RUN[1]) / T, V[i] / T + 0.37]; };
  // the top falls by drop(d) outward, the chamfer rises by rise(d) outward: both normals lean out over the outer face
  const nTop = (d) => { const s = faceSlope(drop, d); return unit([s * IN[0], sy * s * IN[1], 1]); }, nLow = (d) => { const s = faceSlope(rise, d); return unit([s * IN[0], sy * s * IN[1], -1]); };

  for (const [ds, zAt, n, up] of [[outer, topZ, nTop, 1], [outer, lowZ, nLow, -1]])
    satin.push(sheet(ds.map(d => line(d, start(d), boreEnd(d, zAt), zAt, NC)), uvRun(ds), () => [0, 0, up], (i) => n(ds[i])));
  for (const [ds, zAt, n, up] of [[innerTop, topZ, nTop, 1], [innerLow, lowZ, nLow, -1]])
    satin.push(sheet(ds.map(d => line(d, start(d), 0, zAt, NC + 6)), uvRun(ds), () => [0, 0, up], (i) => n(ds[i])));

  // outer face, from the corner to the recess; its two long edges are the softest on the case
  const out = [-IN[0], -sy * IN[1], 0], y0 = B[1] - EASE, zs = (y, f) => { const a = lowZ(0, y) + EASE, b = topZ(0, y) - EASE; return a + (b - a) * f; };
  const faceRows = [0, 0.25, 0.5, 0.75, 1].map(f => Array.from({ length: NC + 1 }, (_, k) => { const ye = boreY(zs(3.3, f)), y = y0 + (ye - y0) * k / NC; return P(onLine(0, y), zs(y, f)); }));
  satin.push(sheet(faceRows, (p) => [(p[0] * RUN[0] + Math.abs(p[1]) * RUN[1]) / T, p[2] / T], () => out, () => out));
  const edge = (zAt) => line(EASE, start(EASE), boreEnd(EASE, zAt), zAt, NC);
  bright.push(ease(faceRows[4], edge(topZ), () => out, () => nTop(EASE)), ease(faceRows[0], edge(lowZ), () => out, () => nLow(EASE)));

  // the scooped wall, hollow side outward, and its eased edges
  const NS = 26, t1 = scoopAt(EASE * 0.9), ts = Array.from({ length: NS + 1 }, (_, i) => t1 * i / NS), wall = (i) => { const n = curveOut(ts[i]); return [n[0], sy * n[1], 0]; };
  const at = ts.map(t => { const p = curve(t), d = Math.max(0, depth(p)), a = lowZ(d, p[1]), b = topZ(d, p[1]); return { p, d, a, b, y: start(Math.max(EASE, d)) }; });
  let run = 0; const U = at.map((q, i) => (i ? run += Math.hypot(q.p[0] - at[i - 1].p[0], q.p[1] - at[i - 1].p[1]) : 0));
  satin.push(sheet(at.map(q => Array.from({ length: 9 }, (_, k) => P(q.p, q.a + EASE + (q.b - q.a - 2 * EASE) * k / 8))), (p, i) => [(SCOOP[0][1] - U[i]) / T, p[2] / T], (p, i) => wall(i), wall));
  bright.push(ease(at.map(q => P(q.p, q.b - EASE)), at.map(q => P(onLine(Math.max(EASE, q.d), q.y), topZ(Math.max(EASE, q.d), q.y))), wall, (i) => nTop(at[i].d)));
  bright.push(ease(at.map(q => P(q.p, q.a + EASE)), at.map(q => P(onLine(Math.max(EASE, q.d), q.y), lowZ(Math.max(EASE, q.d), q.y))), wall, (i) => nLow(at[i].d)));
  const last = at[NS];
  bright.push(ease([0, 0.5, 1].map(f => P(last.p, last.a + EASE + (last.b - last.a - 2 * EASE) * f)), [0, 0.5, 1].map(f => P(onLine(0, y0), zs(y0, f))), () => wall(NS), () => out));

  // the two corners where three eased edges meet
  for (const [f, q, zAt, n] of [[faceRows[4], last.b - EASE, topZ, nTop], [faceRows[0], last.a + EASE, lowZ, nLow]]) {
    const top = edge(zAt)[0], w = wall(NS), nn = [w, out, n(EASE)];
    bright.push(sheet([[P(last.p, q), f[0]], [top, top]], (p) => [p[1] / T, p[2] / T], () => unit(mix(mix(nn[0], nn[1], 0.5), nn[2], 0.33)), (i, j) => (i ? nn[2] : nn[j])));
  }

  // the recess: its round wall, and the wall that ends it behind the crown
  const bore = [0, ...outer].map(d => {
    const yt = boreEnd(Math.max(EASE, d), topZ), yl = boreEnd(Math.max(EASE, d), lowZ), a = Math.asin((topZ(Math.max(EASE, d), yt) - CROWN_Z) / BORE_R), b = Math.asin((lowZ(Math.max(EASE, d), yl) - CROWN_Z) / BORE_R);
    const lim = d === 0 ? EASE : 0;
    return Array.from({ length: 13 }, (_, k) => { const q = (a - lim / 3) + (b + lim / 3 - a + lim / 3) * k / 12, y = BORE_R * Math.cos(q); return P(onLine(d, y), CROWN_Z + BORE_R * Math.sin(q)); });
  });
  satin.push(sheet(bore, (p) => [p[0] / T, p[2] / T], (p) => [0, -p[1], CROWN_Z - p[2]], (i, j, p) => [0, -p[1], CROWN_Z - p[2]]));
  const end = bore[bore.length - 1];
  satin.push(sheet(end.map(p => [0, 0.33, 0.66, 1].map(f => { const y = Math.abs(p[1]) * f; return P(onLine(BORE_D, y), p[2]); })), (p) => [p[1] / T, p[2] / T], () => out, () => out));
  // slivers above and below the round wall's ends, up to the skin
  for (const [zAt, k] of [[topZ, 0], [lowZ, 12]]) {
    const y1 = Math.abs(end[k][1]);
    satin.push(sheet([0, 0.25, 0.5, 0.75, 1].map(f => { const y = y1 * f, p = onLine(BORE_D, y); return [P(p, end[k][2]), P(p, zAt(BORE_D, y))]; }), (p) => [p[1] / T, p[2] / T], () => out, () => out));
  }
}
function faceSlope(f, d) { const h = 0.02, a = Math.max(0, d - h); return (f(d + h) - f(a)) / (d + h - a); }

// ------------------------------------------------------------------------------------------------ middle
function middle(satin, bright) {
  const hx = D.lugGap / 2 + 0.12, R = D.caseR, zu = lugUnder(0), zt = D.caseTop, N = 56;
  const arc = (r, z, sy) => Array.from({ length: N + 1 }, (_, i) => { const x = -hx + 2 * hx * i / N; return [x, sy * Math.sqrt(r * r - x * x), z]; });
  for (const sy of [1, -1]) {
    const cols = (rows) => rows[0].map((_, i) => rows.map(r => r[i])), out = (p) => [p[0], p[1], 0];
    const wall = cols([0, 0.5, 1].map(f => arc(R, zu + EASE + (zt - zu - 2 * EASE) * f, sy)));
    satin.push(sheet(wall, (p) => [Math.atan2(p[0], Math.abs(p[1])) * R / T, p[2] / T], out, (i, j, p) => out(p)));
    for (const [z, s, r0] of [[zt, 1, SEAT_R - 0.3], [zu, -1, D.backR - 0.4]])
      satin.push(sheet(cols([arc(r0, z, sy), arc(R - EASE, z, sy)]), (p) => [p[0] / T, p[1] / T], () => [0, 0, s], () => [0, 0, s]));
    const wallN = (i) => out(wall[i][0]).map(v => v / R);
    bright.push(ease(arc(R, zt - EASE, sy), arc(R - EASE, zt, sy), wallN, () => [0, 0, 1]), ease(arc(R, zu + EASE, sy), arc(R - EASE, zu, sy), wallN, () => [0, 0, -1]));
  }
  const { r0, r1, z } = COLLAR, hollow = [];
  for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; hollow.push([r1 - (r1 - r0) * Math.cos(a), z + (zu - z) * Math.sin(a)]); }
  satin.push(lathe([[[r0 - 0.3, z], [r0, z]], hollow], { segs: 220 }), lathe([[[SEAT_R, 3], [SEAT_R, zt - 0.02]], [[SEAT_R, zt - 0.02], [15.95, zt - 0.02]]], { segs: 200 }));
}

// ------------------------------------------------------------------------------------------------ crown
// Along the crown's axis, from the watch's own axis [R] front-black-2000.png, scaled for its depth; radii from dims.js.
const CROWN = { coneX0: 23.72, coneX1: 24.22, coneR: 2.84, fluteDeep: 0.3, neckR: 2.45, domeR: 2.74, domeX: 24.98, rise: 0.38 };
// [R] z-side04.jpg turned upright: each letter's middle, degrees clockwise from the top; feet at r 1.32, capitals 0.9 high.
const CAP_LETTERS = [-92, -66, -39, -11.5, 12.5, 37, 65.5, 92], CAP_FOOT = 1.3, CAP_H = 0.92, CAP_SQUEEZE = 0.62;
const CAP_LINE = 0.075, CAP_RISE = 0.07;
// The winged hourglass on the cap, right half in mm, y up from the crown's axis: lines as raised on the photograph.
const CAP_LINES = [
  [[0, -0.42], [0.55, -0.42], [0.8, -0.9], [1.0, -0.47], [2.2, -0.47]], [[1.1, -0.86], [2.1, -0.86]], [[0.85, -1.27], [1.78, -1.27]],
  [[0.42, -0.6], [0.42, -2.05]], [[0, -0.6], [0.42, -0.6]], [[0, -2.05], [0.42, -2.05]], [[0, -1.82], [0.42, -1.82]],
  [[0, -0.76], [0.27, -0.76]], [[0, -0.95], [0.16, -0.95]], [[0.36, -0.86], [0, -1.32], [0.36, -1.74]],
];

const domeX = (r) => CROWN.domeX + CROWN.rise * (1 - (r / CROWN.domeR) * (r / CROWN.domeR));

/** A raised shape on the dome: polys (first the outline, then holes) in the picture's own x right, y up. */
function relief(polys, put, P, N) {
  const BEV = 0.032, lie = ([x, y], h) => [-y, x, domeX(Math.hypot(x, y)) + h];
  const tops = polys.map((p, i) => { let q = p.map(put); if ((polyArea(q) > 0) !== (i === 0)) q = q.reverse(); return q; }), feet = tops.map(p => insetPoly(p, -BEV));
  const tri = (a, b, c, na, nb, nc) => { P.push(...a, ...b, ...c); N.push(...na, ...nb, ...nc); };
  const V = tops.map(p => p.map(q => new THREE.Vector2(q[0], q[1]))), flat = tops.flat();
  const up = ([x, y]) => { const s = 2 * CROWN.rise / (CROWN.domeR * CROWN.domeR); return unit([-y * s, x * s, 1]); };
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) {
    const ccw = (flat[b][0] - flat[a][0]) * (flat[c][1] - flat[a][1]) - (flat[c][0] - flat[a][0]) * (flat[b][1] - flat[a][1]) > 0, k = ccw ? [a, b, c] : [a, c, b];
    tri(...k.map(i => lie(flat[i], CAP_RISE)), ...k.map(i => up(flat[i])));
  }
  tops.forEach((p, m) => p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], c = feet[m][i], d = feet[m][(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], q = unit([-n[1] * 0.85, n[0] * 0.85, 0.5]);
    const [A0, B0, C0, D0] = [lie(a, CAP_RISE), lie(b, CAP_RISE), lie(c, -0.01), lie(d, -0.01)];
    tri(A0, C0, D0, q, q, q); tri(A0, D0, B0, q, q, q);
  }));
}

/** The outline of a line `w` wide with mitred bends. */
function stroke(line, w) {
  const n = line.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], p = line[i], u = i ? unit([p[0] - a[0], p[1] - a[1]]) : null, v = i < n - 1 ? unit([b[0] - p[0], b[1] - p[1]]) : null;
    const s = u || v, t = v || u, m = unit([-(s[1] + t[1]), s[0] + t[0]]), k = w / 2 / Math.max(0.35, m[0] * -s[1] + m[1] * s[0]);
    L.push([p[0] + m[0] * k, p[1] + m[1] * k]); R.push([p[0] - m[0] * k, p[1] - m[1] * k]);
  }
  return [...R, ...L.reverse()];
}

function crown(M, F) {
  const { coneX0, coneX1, coneR, fluteDeep, neckR, domeR } = CROWN, R = D.crownR, x0 = D.crownX0, half = 0.4;
  const flute = (phi) => { const u = phi / TAU * FLUTES, t = Math.abs(u - Math.round(u)); return R - (t < half ? fluteDeep * 0.5 * (1 + Math.cos(Math.PI * t / half)) : 0); };
  const cone = (x) => R + 0.02 - Math.max(0, x - coneX0) * (R - coneR) / (coneX1 - coneX0), back = (x) => 2.88 + (x - x0) * 1.3;
  const body = [[1.8, x0]], NX = 16;
  for (let i = 0; i <= 8; i++) body.push([R, x0 + 0.001 + 0.3 * i / 8]);
  for (let i = 1; i <= 4; i++) body.push([R, x0 + 0.3 + (coneX0 - x0 - 0.35) * i / 4]);
  for (let i = 0; i <= NX; i++) body.push([R, coneX0 - 0.03 + (coneX1 - coneX0 + 0.03) * i / NX]);
  const shape = (r, x, phi) => (r < 2 ? [r, x] : [Math.min(flute(phi), cone(x), back(x)), x]);
  const fluted = lathe([body.slice(0, 2), body.slice(1)], { segs: FLUTES * 24, mod: shape });
  const neck = lathe([[[coneR, coneX1], [neckR, coneX1 + 0.02]], [[neckR, coneX1 + 0.02], [neckR, 24.5]]], { segs: 96 });
  const tube = lathe([[[2.2, 20.7], [2.2, x0 + 0.1]]], { segs: 64 });
  // the cap: a full round edge, a fine step, then the dome
  const cr = D.crownCapR, side = [], dome = [];
  side.push([neckR - 0.1, 24.42]);
  for (let i = 0; i <= 8; i++) { const a = (-80 + 80 * i / 8) * DEG; side.push([cr - 0.2 + 0.2 * Math.cos(a), 24.64 + 0.2 * Math.sin(a)]); }
  for (let i = 1; i <= 8; i++) { const a = 80 * i / 8 * DEG; side.push([cr - 0.2 + 0.2 * Math.cos(a), 24.76 + 0.2 * Math.sin(a)]); }
  for (let i = 0; i <= 22; i++) { const r = domeR * (1 - i / 22); dome.push([r, domeX(r)]); }
  const cap = lathe([side, [side[side.length - 1], [domeR, CROWN.domeX]], dome], { segs: 160 });

  const P = [], N = [];
  longinesLetters(CAP_H, 'medium').forEach((g, i) => {
    const a = CAP_LETTERS[i] * DEG, c = Math.cos(a), s = Math.sin(a);
    relief(g.polys, ([x, y]) => { const X = x * CAP_SQUEEZE, Y = CAP_FOOT + y; return [X * c + Y * s, -X * s + Y * c]; }, P, N);
  });
  // a line that starts on the middle runs on into its mirror image; any other is drawn twice
  const mirror = (l) => l.map(([x, y]) => [-x, y]);
  for (const line of CAP_LINES)
    for (const l of line[0][0] === 0 ? [[...mirror(line.slice(1)).reverse(), ...line]] : [line, mirror(line)]) relief([stroke(l, CAP_LINE)], (p) => p, P, N);
  const raised = new THREE.BufferGeometry();
  raised.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  raised.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  raised.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));

  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(fluted, F.flank, 'crown flutes'), part(cap, F.flank, 'crown cap'), part(raised, F.flank, 'crown name and emblem', false), part(merge([neck, tube]), M.dark, 'crown groove', false));
  g.rotation.y = Math.PI / 2;
  g.position.z = CROWN_Z;
  return g;
}

function part(geo, mat, name, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = true;
  return m;
}

export async function buildCase({ M, F, report }) {
  const group = new THREE.Group(), satin = [], bright = [];
  for (const sy of [1, -1]) { lug(-1, sy, 0, satin, bright); lug(1, sy, SCOOP[0][1], satin, bright); guard(sy, satin, bright); }
  middle(satin, bright);
  const inside = M.dark.clone();
  inside.name = 'case inside'; inside.side = THREE.DoubleSide;
  group.add(part(slantTips(merge(satin)), M.brushed, 'case, brushed'), part(slantTips(merge(bright)), M.polished, 'case, eased edges'),
    part(lathe([[[0, FLOOR_Z], [16, FLOOR_Z]], [[16, FLOOR_Z], [16, D.caseTop - 0.02]]], { segs: 120 }), inside, 'case inside', false), crown(M, F));

  const need = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
  need(Math.abs(DEPTH_A - DROP[DROP.length - 1][0]) < 0.06, `the guard's profile ends at ${DROP[DROP.length - 1][0]}, its scoop starts at ${DEPTH_A.toFixed(2)}`);
  need(CROWN_Z + D.crownR < D.toothZ1 && BORE_R > D.crownR, 'the crown does not fit its recess');
  need(onLine(BORE_D, 0)[0] < D.crownX0, 'the crown stands inside the case');
  need(COLLAR.r1 < D.caseR - 0.24, 'the collar runs into the end links');
  return { group };
}
