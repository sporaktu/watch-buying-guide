// The mid-case, its four lugs, the two crown guards, the crown and its tube.
//
// Everything brushed is one material and one closed skin, laid as patches that share their edges:
//   lugs     swept along lugTop(y) from the middle (9 o'clock side) or from the guard's scoop (3 o'clock side) to the tip:
//            flank, top, underside, inner face
//   guards   a side profile (sloping top, crisp edge, upright outer face that rolls into a lower chamfer) swept along the outer
//            face's own direction, from the scooped corner to the round recess the crown sits in
//   middle   the round wall between the lugs, the top under the bezel, a hollow collar down to the screwed back
// Every outer edge is eased by a hair of polished round (EASE): the photographs show crisp edges and no wide polished bevel.
// The crown is built along +Z and laid along +X: seen from 3 o'clock with the crystal up, its text runs left to right.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D, lugTop, lugSlope, lugUnder, flankX, guardDrop, guardRise } from './dims.js';

// The crown guard's plan: a quadratic curve for the scooped corner (its first x comes from flankX), then a flat face.
const SCOOP = [[0, D.guardY0], [D.guardCX, D.guardCY], [D.guardX1, D.guardY1]], FACE_END = [D.guardX2, D.guardY2];
const BORE_R = D.guardBoreR, BORE_D = D.guardBoreDeep, CROWN_Z = D.crownZ, FLUTES = D.crownFlutes, TIP_SLANT = D.lugTipSlant;

const EASE = 0.08;
const SEAT_R = 20.15;         // the case's top under the bezel stands on a round wall here
const FLOOR_Z = 3.2;          // [contract] dark floor under the dial
const T = BRUSH_TILE;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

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

/** An eased edge's section: from p to q, bulging a little along the normal half way between theirs. */
const NE = 4;
function bow(p, q, np, nq) {
  const n = unit(mix(np, nq, 0.5)), w = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  return Array.from({ length: NE + 1 }, (_, k) => { const t = k / NE, up = 0.72 * w * t * (1 - t); return mix(p, q, t).map((v, c) => v + n[c] * up); });
}
/** Vertex colours: how much light reaches a place, by its position. */
function shade(g, f = () => 1) {
  const P = g.attributes.position, c = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) c.fill(f(P.getX(i), P.getY(i), P.getZ(i)), i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** The small polished round between two edges: a and b are matching points, na and nb the normals of their surfaces. */
function ease(a, b, na, nb) {
  const N = NE, rows = a.map((p, i) => bow(p, b[i], na(i), nb(i)));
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
  satin.push(sheet(row.map(r => across(inner(D.backR - 0.4, r.y), r.x - r.e, 6).map(x => P(x, r.y, r.zu))), (p) => [Math.abs(p[1]) / T, p[0] / T], () => [0, 0, -1], down));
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
// The guard's lines, and the grain that follows them, lie along its outer face and bend into the lug's own direction
// before they reach the lug, and again at 3 o'clock, where the two guards' lines meet behind the crown: LEAN is how far
// a line has moved over by y.
const Y0 = SCOOP[0][1], BEND = 1.7, BEND0 = 2;
const turn = (v) => { const u = clamp01(v); return u * u * u - u * u * u * u / 2; };
const LEAN = (y) => -RUN[0] / RUN[1] * (BEND * turn((y - Y0 + BEND) / BEND) - BEND0 * turn((BEND0 - y) / BEND0));
const depth = (p) => (p[0] - LEAN(p[1]) - B[0]) * IN[0] + (p[1] - B[1]) * IN[1];
const curve = (t) => { const u = 1 - t; return [0, 1].map(k => u * u * A[k] + 2 * u * t * C1[k] + t * t * B[k]); };
const curveOut = (t) => { const d = [0, 1].map(k => 2 * (1 - t) * (C1[k] - A[k]) + 2 * t * (B[k] - C1[k])); return unit([-d[1], d[0]]); };
/** The scoop held back by the eased edge: where the guard's top and chamfer start. */
const held = (t) => { const p = curve(t), n = curveOut(t); return [p[0] - EASE * n[0], p[1] - EASE * n[1]]; };
const DEPTH_A = depth(A);
/** The scoop's parameter where its held-back line lies d in from the outer face. */
function scoopAt(d) { let a = 0, b = 1; for (let i = 0; i < 48; i++) { const m = (a + b) / 2; if (depth(held(m)) > d) a = m; else b = m; } return (a + b) / 2; }
const onLine = (d, y) => { const s = (y - B[1] - IN[1] * d) / RUN[1]; return [B[0] + IN[0] * d + RUN[0] * s + LEAN(y), y]; };
const topZ = (d, y) => lugTop(y) - guardDrop(d)[0], lowZ = (d, y) => lugUnder(y) + guardRise(d)[0];
const boreY = (z) => Math.sqrt(Math.max(0, BORE_R * BORE_R - (z - CROWN_Z) * (z - CROWN_Z)));
/** Where a line at depth d runs into the recess, on the guard's top or on its chamfer. */
function boreEnd(d, zAt) { let y = 2.5; for (let i = 0; i < 8; i++) y = boreY(zAt(d, y)); return y; }

/** The scoop's parameter where the curve itself lies d in from the outer face. */
function curveAt(d) { let a = 0, b = 1; for (let i = 0; i < 48; i++) { const m = (a + b) / 2; if (depth(curve(m)) > d) a = m; else b = m; } return (a + b) / 2; }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The lower edge of the scooped wall runs along the chamfer, climbs the guard's round and stands upright in the corner of
 *  the outer face, all one curve. For each station: t, z of the wall's side of the eased edge; d, y of the guard's side. */
function lowerEdge() {
  const HELD = 5, ALONG = 14, UP = 12, R = D.guardRound, tb = scoopAt(BORE_D), turned = 1.0, tr = curveAt(R * (1 - Math.cos(turned)));
  const at = (k) => {                                              // k: 0 to HELD + ALONG along the chamfer, then up the round
    if (k <= HELD) return [tb * k / HELD, null];
    if (k <= HELD + ALONG) return [tb + (tr - tb) * (k - HELD) / ALONG, null];
    const d = R * (1 - Math.cos(turned * (1 - (k - HELD - ALONG) / UP)));
    return [d < 1e-9 ? 1 : curveAt(d), d];
  };
  const point = (k) => { const [t, d] = at(k), p = curve(t); return [...p, lowZ(d ?? Math.max(0, depth(p)), p[1])]; };
  const all = HELD + ALONG + UP, out = [];
  for (let i = 0; i <= all; i++) {
    const [t] = at(i), c = point(i), n2 = curveOut(t), n = [...n2, 0], h = 0.02, bend = i >= HELD + ALONG;
    const a = point(Math.max(bend ? HELD + ALONG : 0, i - h)), b = point(Math.min(all, i + h)), run = i === all ? [0, 0, 1] : unit(b.map((v, k) => v - a[k]));
    const dc = i === all ? 0 : Math.max(0, depth(c)), ang = guardRise(dc)[1], face = [-IN[0] * Math.cos(ang), -IN[1] * Math.cos(ang), -Math.sin(ang)];
    const along = [n2[1], -n2[0]];                                 // the wall's own direction, towards the outer face
    let w = cross(run, n), q = cross(run, face);
    if (w[2] - w[0] * along[0] - w[1] * along[1] < 0) w = w.map(v => -v);
    if (dot(q, n) > 0) q = q.map(v => -v);
    const e = 1e-4, speed = Math.hypot(curve(t)[0] - curve(t - e)[0], curve(t)[1] - curve(t - e)[1]) / e;
    const plan = [c[0] + EASE * q[0], c[1] + EASE * q[1]];
    out.push({ t: i ? t + EASE * (w[0] * along[0] + w[1] * along[1]) / speed : 0, z: c[2] + EASE * w[2], d: i === HELD ? BORE_D : i === all ? 0 : Math.max(0, depth(plan)), y: i ? plan[1] : Y0 });
  }
  return { HELD, list: out };
}
const LOWER = lowerEdge();

function guard(sy, satin, bright) {
  const P = (p, z) => [p[0], sy * p[1], z], NC = 18, { HELD, list } = LOWER, NS = list.length - 1;
  // Stations along the scoop. The lines of the guard's top and of its lower side start at the very points where the eased
  // edges end, so no crack opens between them; one station falls where the recess ends.
  const tipY = held(scoopAt(EASE))[1], out = [-IN[0], -sy * IN[1], 0];
  const low = list.map(({ d, y }) => ({ d, y })), top = list.map(({ t }, i) => {
    const h = held(t), d = i === HELD ? BORE_D : depth(h);
    return d > EASE ? { d, y: i ? h[1] : Y0 } : { d: EASE, y: tipY };
  });
  const flat = (more) => more.map(d => ({ d, y: Y0 }));
  const line = ({ d, y: y0 }, y1, zAt, n) => Array.from({ length: n + 1 }, (_, k) => { const y = y0 + (y1 - y0) * k / n; return P(onLine(d, y), zAt(d, y)); });
  const uvRun = (ls) => (p, i) => [(Y0 - (Y0 - Math.abs(p[1])) * 1.02) / T, (onLine(ls[i].d, Y0)[0] + (ls[i].d < 1 ? guardRise(ls[i].d)[0] - guardRise(1)[0] : 0)) / T];
  // the top falls outward, the lower side turns from the outer face's own direction to straight down
  const nTop = (d) => { const s = guardDrop(d)[1]; return unit([s * IN[0], sy * s * IN[1], 1]); };
  const nLow = (d) => { const a = guardRise(d)[1]; return [out[0] * Math.cos(a), out[1] * Math.cos(a), -Math.sin(a)]; };

  for (const [ls, more, zAt, n, up] of [[top, flat([3.7, 4.3, 5.2]), topZ, nTop, 1], [low, flat([3.8, 4.8, 5.8]), lowZ, nLow, -1]]) {
    const outer = ls.slice(HELD), inner = [...ls.slice(0, HELD + 1).reverse(), ...more], lean = (d) => [out[0], out[1], up];
    satin.push(sheet(outer.map(l => line(l, boreEnd(l.d, zAt), zAt, NC)), uvRun(outer), lean, (i) => n(outer[i].d)));
    satin.push(sheet(inner.map(l => line(l, 0, zAt, NC + 6)), uvRun(inner), () => [0, 0, up], (i) => n(inner[i].d)));
  }

  // the recess's round wall, line by line from its end out to the face
  const NB = 12, ring = (dt, lim, dl) => {
    const yt = boreEnd(dt, (e, y) => topZ(e, y) - lim), yl = boreEnd(dl, lowZ), a = Math.asin((topZ(dt, yt) - lim - CROWN_Z) / BORE_R), b = Math.asin((lowZ(dl, yl) - CROWN_Z) / BORE_R);
    return Array.from({ length: NB + 1 }, (_, k) => { const f = k / NB, q = a + (b - a) * f; return P(onLine(dt + (dl - dt) * f, BORE_R * Math.cos(q)), CROWN_Z + BORE_R * Math.sin(q)); });
  };
  const bore = [...top.slice(HELD).map((l, i) => ring(l.d, 0, low[HELD + i].d)), ring(0, EASE, 0)], rim = bore[bore.length - 1], end = bore[0];

  // the outer face, from the scooped corner to the recess: its foot is the first line of the round, with no edge between
  const y0 = low[NS].y, zs = (y, f) => { const a = lowZ(0, y), b = topZ(0, y) - EASE; return a + (b - a) * f; };
  const ys = rim.map(p => Math.abs(p[1])).reverse(), fs = [...rim].reverse().map((p, i) => (p[2] - zs(ys[i], 0)) / (zs(ys[i], 1) - zs(ys[i], 0)));
  const face = fs.map((f, i) => Array.from({ length: NC + 1 }, (_, k) => { const y = y0 + (ys[i] - y0) * k / NC; return P(onLine(0, y), zs(y, f)); }));
  satin.push(sheet(face, (p) => [(Y0 - (Y0 - Math.abs(p[1])) * 1.02) / T, (onLine(0, Y0)[0] + p[2] - lugUnder(0) - guardRise(1)[0]) / T], () => out, () => out));
  const crest = line(top[NS], boreEnd(EASE, topZ), topZ, NC);
  bright.push(ease(face[NB], crest, () => out, () => nTop(EASE)));   // the one crisp edge of the guard

  // the scooped wall, hollow side outward, and its eased edges
  const wall = (i) => { const n = curveOut(list[i].t); return [n[0], sy * n[1], 0]; };
  const at = list.map(({ t, z }) => { const p = curve(t); return { p, a: z, b: topZ(Math.max(0, depth(p)), p[1]) - EASE }; }), last = at[NS];
  let run = 0; const U = at.map((q, i) => (i ? run += Math.hypot(q.p[0] - at[i - 1].p[0], q.p[1] - at[i - 1].p[1]) : 0));
  satin.push(sheet(at.map(q => Array.from({ length: 9 }, (_, k) => P(q.p, q.a + (q.b - q.a) * k / 8))), (p, i) => [(Y0 - U[i]) / T, p[2] / T], (p, i) => wall(i), wall));
  bright.push(ease(at.map(q => P(q.p, q.b)), top.map(l => P(onLine(l.d, l.y), topZ(l.d, l.y))), wall, (i) => nTop(top[i].d)));
  bright.push(ease(at.map(q => P(q.p, q.a)), low.map(l => P(onLine(l.d, l.y), lowZ(l.d, l.y))), wall, (i) => nLow(low[i].d)));
  bright.push(ease(fs.map(f => P(last.p, last.a + (last.b - last.a) * f)), face.map(r => r[0]), () => wall(NS), () => out));
  // the upper corner, where three eased edges meet
  {
    const tip = crest[0], w = wall(NS), up = nTop(EASE), l = bow(P(last.p, last.b), tip, w, up), r = bow(face[NB][0], tip, out, up), lean = (i, j) => mix(mix(w, out, j / NE), up, i / NE);
    bright.push(sheet(l.map((p, i) => (i < NE ? bow(p, r[i], lean(i, 0), lean(i, NE)) : Array(NE + 1).fill(tip))), (p) => [p[1] / T, p[2] / T], (p, i, j) => lean(i, j), lean));
  }

  const recess = [], axis = (v) => [0, -v[1], CROWN_Z - v[2]];
  const arch = bow(face[NB][NC], crest[NC], out, nTop(EASE));       // the eased edge ends in a slight bow: closed against the recess
  recess.push(sheet([arch, arch.map((_, k) => mix(face[NB][NC], crest[NC], k / NE))], (v) => [v[0] / T, v[2] / T], axis, (i, j, v) => axis(v)));
  recess.push(sheet(bore, (p) => [p[0] / T, p[2] / T], axis, (i, j, p) => axis(p)));
  recess.push(sheet(end.map(p => [0, 0.33, 0.66, 1].map(f => { const y = Math.abs(p[1]) * f; return P(onLine(BORE_D, y), p[2]); })), (p) => [p[1] / T, p[2] / T], () => out, () => out));
  // slivers above and below the round wall's ends, up to the skin
  for (const [zAt, k] of [[topZ, 0], [lowZ, NB]]) {
    const y1 = Math.abs(end[k][1]);
    recess.push(sheet([0, 0.25, 0.5, 0.75, 1].map(f => { const y = y1 * f, p = onLine(BORE_D, y); return [P(p, end[k][2]), P(p, zAt(BORE_D, y))]; }), (p) => [p[1] / T, p[2] / T], () => out, () => out));
  }
  // little light reaches the bottom of the recess
  satin.push(...recess.map(g => shade(g, (x, y) => { const d = depth([x, Math.abs(y)]); return 0.75 - 0.55 * smooth(d / 1.8); })));
}

// ------------------------------------------------------------------------------------------------ middle
function middle(satin, bright) {
  const hx = D.lugGap / 2 + 0.12, R = D.caseR, zu = lugUnder(0), zt = D.caseTop, N = 56, RINGZ = 4.4, tiles = Math.round(TAU * R / T);
  const arc = (r, z, sy) => Array.from({ length: N + 1 }, (_, i) => { const x = -hx + 2 * hx * i / N; return [x, sy * Math.sqrt(r * r - x * x), z]; });
  const cols = (rows) => rows[0].map((_, i) => rows.map(r => r[i])), out = (p) => [p[0], p[1], 0], uvWall = (p) => [Math.atan2(p[0], p[1]) / TAU * tiles, p[2] / T];
  for (const sy of [1, -1]) {                                       // the wall between the lugs; its middle never crosses the seam of atan2
    const wall = cols([0, 0.5, 1].map(f => arc(R, zu + EASE + (RINGZ - zu - EASE) * f, sy)));
    satin.push(sheet(wall, sy > 0 ? uvWall : (p) => [0.5 * tiles - Math.atan2(p[0], -p[1]) / TAU * tiles, p[2] / T], out, (i, j, p) => out(p)));
    satin.push(sheet(cols([arc(D.backR - 0.4, zu, sy), arc(R - EASE, zu, sy)]), (p) => [p[0] / T, p[1] / T], () => [0, 0, -1], () => [0, 0, -1]));
    bright.push(ease(arc(R, zu + EASE, sy), arc(R - EASE, zu, sy), (i) => out(wall[i][0]).map(v => v / R), () => [0, 0, -1]));
  }
  // The case's round top edge runs all the way round, under the bezel, and is let into the lugs, whose tops fall away
  // from it. At 3 and 9 o'clock it is held just inside the flank, which is a little flatter than a circle there.
  const NR = 240, ring = (r, z) => Array.from({ length: NR + 1 }, (_, i) => { const a = -Math.PI + TAU * i / NR; const y = r * Math.cos(a), x = r * Math.sin(a); return [Math.sign(x) * Math.min(Math.abs(x), flankX(Math.abs(y)) - 0.04 - (R - r)), y, z]; });
  const upper = cols([ring(R, RINGZ), ring(R, (RINGZ + zt) / 2), ring(R, zt - EASE)]);
  satin.push(sheet(upper, (p, i) => [(i / NR - 0.5) * tiles, p[2] / T], out, (i, j, p) => out(p)));
  satin.push(sheet(cols([ring(SEAT_R - 0.3, zt), ring(R - EASE, zt)]), (p) => [p[0] / T, p[1] / T], () => [0, 0, 1], () => [0, 0, 1]));
  bright.push(ease(ring(R, zt - EASE), ring(R - EASE, zt), (i) => out(upper[i][0]).map(v => v / R), () => [0, 0, 1]));
  // under the flank the case hollows in, down to the back's rim
  const r0 = D.backR + 0.04, r1 = D.hollowR, z = D.hollowZ, hollow = [];
  for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; hollow.push([r1 - (r1 - r0) * Math.cos(a), z + (zu - z) * Math.sin(a)]); }
  satin.push(shade(lathe([[[r0 - 0.3, z], [r0, z]], hollow], { segs: 220 }), (x, y) => 1 - 0.6 * smooth((r1 - Math.hypot(x, y)) / (r1 - r0))), lathe([[[SEAT_R, 3], [SEAT_R, zt - 0.02]], [[SEAT_R, zt - 0.02], [15.95, zt - 0.02]]], { segs: 200 }));
}

// ------------------------------------------------------------------------------------------------ crown
// Along the crown's axis, from the watch's own axis [R] front-black-2000.png, scaled for its depth; radii from dims.js.
const CROWN = { coneX0: 23.72, coneX1: D.crownX1, coneR: 2.84, fluteDeep: 0.3, neckR: 2.45, domeR: 2.74, domeX: 24.98, rise: D.crownX2 - 24.98 };
// The cap's relief: thin raised lines, round in section, read off aBlogtoWatch's side view of the 42 mm after the cap was
// drawn square on. That crown had been screwed down 17 degrees anticlockwise of upright: with that taken out, its bars lie
// level and its letters stand evenly about 12. [R] all, mm, x right and y towards the crystal from the crown's axis.
const CAP_PEN = 0.115, CAP_RISE = 0.075, CAP_FOOT = 1.3, CAP_H = 0.92, W = 0.19;
const arcPts = (cx, cy, rx, ry, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
// Plain capitals without serifs, each a list of lines; y from the foot.
const CAPITALS = {
  L: [[[-W, CAP_H], [-W, 0], [W, 0]]],
  O: [[...arcPts(0, CAP_H - W, W, W, 0, 180), ...arcPts(0, W, W, W, 180, 360), [W, CAP_H - W]]],
  N: [[[-W, 0], [-W, CAP_H], [W, 0], [W, CAP_H]]],
  G: [[...arcPts(0, CAP_H - W, W, W, 5, 180), ...arcPts(0, W, W, W, 180, 360), [W, 0.42 * CAP_H], [0.02, 0.42 * CAP_H]]],
  I: [[[0, 0], [0, CAP_H]]],
  E: [[[W, CAP_H], [-W, CAP_H], [-W, 0], [W, 0]], [[-W, 0.53 * CAP_H], [0.7 * W, 0.53 * CAP_H]]],
  S: [[...arcPts(0, 0.73 * CAP_H, W, 0.27 * CAP_H, 15, 270, 18), ...arcPts(0, 0.23 * CAP_H, W, 0.23 * CAP_H, 90, -165, 18).slice(1)]],
};
const CAP_WORD = [['L', -90], ['O', -65.5], ['N', -38.7], ['G', -10.5], ['I', 12.5], ['N', 35], ['E', 64.5], ['S', 91]];   // degrees clockwise
// The emblem's right half: a line from the box's top out and down into a notch, up and out along the wing's top bar; three
// shorter bars under it; the tall box with its hourglass.
const CAP_EMBLEM = [
  [[-0.57, -0.5], [0.57, -0.5]], [[0.57, -0.5], [0.8, -0.95], [1.02, -0.5], [2.2, -0.5]], [[1.06, -0.93], [2.05, -0.93]], [[0.82, -1.36], [1.72, -1.36]], [[0.82, -1.79], [1.42, -1.79]],
  [[0.41, -0.68], [0.38, -2.08]], [[-0.4, -0.8], [0.4, -0.8]], [[-0.39, -1.85], [0.39, -1.85]], [[-0.38, -2.08], [0.38, -2.08]], [[-0.15, -1.02], [0.15, -1.02]], [[0.27, -1.12], [-0.21, -1.72]],
];

const domeX = (r) => CROWN.domeX + CROWN.rise * (1 - (r / CROWN.domeR) * (r / CROWN.domeR));

/** Lays one raised line on the dome, round in section with round ends; a sharp corner is two lines whose ends lie in each
 *  other. Its sides darken towards the foot, where the photograph shows a line of shade. */
function bead(line, pen, S) {
  const parts = [[line[0]]];
  for (let i = 1; i < line.length; i++) {
    parts[parts.length - 1].push(line[i]);
    if (i === line.length - 1) break;
    const u = unit([line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]]), v = unit([line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]]);
    if (u[0] * v[0] + u[1] * v[1] < 0.8) parts.push([line[i]]);
  }
  const NA = 8, w = pen / 2, sag = 2 * CROWN.rise / (CROWN.domeR * CROWN.domeR);
  for (const l of parts) {
    const n = l.length, rings = [], dir = (i) => unit([l[Math.min(n - 1, i + 1)][0] - l[Math.max(0, i - 1)][0], l[Math.min(n - 1, i + 1)][1] - l[Math.max(0, i - 1)][1]]);
    for (const a of [90, 60, 30]) rings.push([l[0], dir(0), -a * DEG]);
    l.forEach((p, i) => rings.push([p, dir(i), 0]));
    for (const a of [30, 60, 90]) rings.push([l[n - 1], dir(n - 1), a * DEG]);
    const first = S.P.length / 3;
    for (const [p, t, a] of rings) for (let k = 0; k <= NA; k++) {
      const q = Math.PI * k / NA, side = Math.cos(q), rise = Math.sin(q), across = side * Math.cos(a), ahead = Math.sin(a) * Math.abs(side);
      // the round end: the section swings about the line's last point
      const ox = -t[1] * across + t[0] * ahead, oy = t[0] * across + t[1] * ahead, x = p[0] + w * ox, y = p[1] + w * oy, up = unit([x * sag, y * sag, 1]);
      const nn = unit([ox + up[0] * rise * 1.2, oy + up[1] * rise * 1.2, up[2] * rise * 1.2 + 0.05]), h = CAP_RISE * Math.pow(rise, 0.8) - 0.004, z = domeX(Math.hypot(x, y)) + h;
      S.P.push(-y, x, z); S.N.push(-nn[1], nn[0], nn[2]); const c = 0.25 + 0.75 * smooth(rise * 1.15); S.C.push(c, c, c);
    }
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < NA; k++) { const q = first + i * (NA + 1) + k; S.I.push(q, q + 1, q + NA + 1, q + 1, q + NA + 2, q + NA + 1); }
  }
}

function crown(M, F) {
  const { coneX0, coneX1, coneR, fluteDeep, neckR, domeR } = CROWN, R = D.crownR, x0 = D.crownX0, half = 0.4;
  // round scoops with narrow ridges between them: where the front cone cuts them their ends are round, as photographed
  const flute = (phi) => { const u = phi / TAU * FLUTES, t = Math.abs(u - Math.round(u)); return R - (t < half ? fluteDeep * Math.pow(1 - (t / half) * (t / half), 0.72) : 0); };
  const cone = (x) => R + 0.02 - Math.max(0, x - coneX0) * (R + 0.02 - coneR) / (coneX1 - coneX0), back = (x) => 2.88 + (x - x0) * 1.3;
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
  side.push([neckR - 0.1, D.crownCapX]);
  for (let i = 0; i <= 8; i++) { const a = (-80 + 80 * i / 8) * DEG; side.push([cr - 0.2 + 0.2 * Math.cos(a), 24.64 + 0.2 * Math.sin(a)]); }
  for (let i = 1; i <= 8; i++) { const a = 80 * i / 8 * DEG; side.push([cr - 0.2 + 0.2 * Math.cos(a), 24.76 + 0.2 * Math.sin(a)]); }
  for (let i = 0; i <= 22; i++) { const r = domeR * (1 - i / 22); dome.push([r, domeX(r)]); }
  const cap = lathe([side, [side[side.length - 1], [domeR, CROWN.domeX]], dome], { segs: 160 });

  const S = { P: [], N: [], C: [], I: [] };
  for (const [ch, deg] of CAP_WORD) {
    const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
    for (const l of CAPITALS[ch]) bead(l.map(([x, y]) => [x * c + (y + CAP_FOOT) * s, -x * s + (y + CAP_FOOT) * c]), CAP_PEN, S);
  }
  for (const l of CAP_EMBLEM) {
    const pen = l.some(p => Math.abs(p[0]) > 0.5) ? CAP_PEN : 0.085;   // the lines inside the box are finer
    bead(l, pen, S);
    if (l[0][0] !== -l[1][0] || l[0][1] !== l[1][1]) bead(l.map(([x, y]) => [-x, y]), pen, S);
  }
  const raised = new THREE.BufferGeometry();
  raised.setAttribute('position', new THREE.Float32BufferAttribute(S.P, 3));
  raised.setAttribute('normal', new THREE.Float32BufferAttribute(S.N, 3));
  raised.setAttribute('color', new THREE.Float32BufferAttribute(S.C, 3));
  raised.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(S.P.length / 3 * 2), 2));
  raised.setIndex(S.I);

  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(fluted, F.flank, 'crown flutes'), part(cap, F.flank, 'crown cap'), part(raised, F.flankAO, 'crown name and emblem', false), part(merge([neck, tube]), M.dark, 'crown groove', false));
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
  for (const g of satin) if (!g.attributes.color) shade(g);
  group.add(part(slantTips(merge(satin)), M.brushedAO, 'case, brushed'), part(slantTips(merge(bright)), M.polished, 'case, eased edges'),
    part(lathe([[[0, FLOOR_Z], [16, FLOOR_Z]], [[16, FLOOR_Z], [16, D.caseTop - 0.02]]], { segs: 120 }), inside, 'case inside', false), crown(M, F));

  const need = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
  need(guardDrop(DEPTH_A)[0] < 0.01 && guardRise(DEPTH_A)[0] < 0.01, 'the guard does not meet the lug where its scoop starts');
  need(LOWER.list.every((l, i, all) => !i || (l.d <= all[i - 1].d + 1e-6 && l.t >= all[i - 1].t - 1e-6)), 'the guard\'s lower edge doubles back');
  need(CROWN_Z + D.crownR < D.toothZ1 && BORE_R > D.crownR, 'the crown does not fit its recess');
  need(onLine(BORE_D, 0)[0] < D.crownX0, 'the crown stands inside the case');
  return { group };
}
