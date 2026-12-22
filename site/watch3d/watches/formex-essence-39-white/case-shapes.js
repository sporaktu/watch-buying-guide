// The Essence 39's lower case and crown as surfaces. One quarter of the case (x > 0, y > 0) is walked once round its plan
// outline: every stretch of that line gives an upright wall, an edge above it and an edge below it, and the top and the
// underside are then ruled between those edges and the dial's own circles. case.js mirrors the quarter and gives the metal.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, insetPoly, lathe, roundPoly } from '../../kit/geo.js';
import { D, backOutline, flankX, caseTopZ, creaseDist, creaseY, shoulderTopZ } from './dims.js';
import { MARK } from './logo.js';

// --- read off the pictures here ---
// NOT IN DIMS: the flat recess milled across the whole height of the flank behind the crown (look22, older Fratello 3)
export const RECESS = { half: 2.5, ramp: 0.14, depth: 0.4 };
// NOT IN DIMS: how far each edge is cut back: [in from the wall, down or up the wall]
const EDGE = { top: [0.22, 0.28], low: [0.16, 0.13], fine: [0.08, 0.1], fineLow: [0.08, 0.08], tiny: [0.05, 0.05] };
const CORNER = 0.27;             // [R] the upright polished bevel at the lug's outer corner takes this much off each side
const TIP = 0.05;                // [E] and the eased edge at its inner corner
const FILLET = 0.3;              // [R] round corner between the lug's cheek and the round wall (look24)
const RIM_Z = D.backPlateZ + 0.02;             // the level underside round the back plate, a hair above the plate's face
const SEAM_DEEP = 0.8;           // the wall of the plate's opening goes up to here; the seam is dark at its bottom
const BAR = { y: 19.2, z: 2.4, r: 0.45 };                               // [R] hole for the strap's bar in each cheek
// NOT IN DIMS: the crown (look22, C at 24.5 px/mm there; Fratello 4)
export const CROWN = { root: 2.66, bevel: 0.32, collarR: 2.15, mark: 1.6, sunk: 0.07, wall: 0.08, dome: 0.18, rim: 2.42 };

const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const sorted = (...lists) => [...new Set(lists.flat().map(v => +v.toFixed(7)))].sort((a, b) => a - b);
const root = (f, a, b) => { const s = f(a) > 0; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if ((f(m) > 0) === s) a = m; else b = m; } return (a + b) / 2; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
const lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const on = (r, a) => [r * Math.cos(a), r * Math.sin(a)];

// ---------------------------------------------------------------- surfaces

/** A geometry from points, normals, uv in mm (first along the grain) and triangles; each is turned to face its normals. */
function solid(P, N, U, tris, C = null) {
  const idx = [];
  for (const [a, b, c] of tris) {
    const g = cross(sub(P[b], P[a]), sub(P[c], P[a]));
    if (Math.hypot(...g) < 1e-9) continue;
    if (dot(g, N[a]) + dot(g, N[b]) + dot(g, N[c]) > 0) idx.push(a, b, c); else idx.push(a, c, b);
  }
  const g = new THREE.BufferGeometry(), set = (k, v, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  set('position', P.flat(), 3); set('normal', N.flat(), 3); set('uv', U.flat().map(v => v / BRUSH_TILE), 2);
  if (C) set('color', C.flatMap(v => [v, v, v]), 3);
  g.setIndex(idx);
  return g;
}
const planar = (p) => [p[1], p[0]];                                     // brushed from 12 to 6
/** A surface from rows of points, all of one length. normal(p, i, j), uv(p, i, j) in mm, shade(p) grey for an AO metal. */
function sheet(rows, normal, { uv = planar, shade = null } = {}) {
  const n = rows[0].length, P = [], N = [], U = [], tris = [];
  rows.forEach((row, i) => row.forEach((p, j) => {
    P.push(p); N.push(unit(normal(p, i, j))); U.push(uv(p, i, j));
    if (i && j) { const d = i * n + j; tris.push([d - n - 1, d - 1, d - n], [d - 1, d, d - n]); }
  }));
  return solid(P, N, U, tris, shade && P.map(shade));
}
/** Straight lines from A[i] to B[i] at the fractions ts, or ts(a, b), each point set to its height z(r, x, y). */
const ruled = (A, B, ts, z) => A.map((a, i) => (typeof ts === 'function' ? ts(a, B[i]) : ts).map(t => { const x = mix(a[0], B[i][0], t), y = mix(a[1], B[i][1], t); return [x, y, z(Math.hypot(x, y), x, y)]; }));
/** A polished edge between the lines T and S, bulged a little so that some of it always finds a light. out(i): its side. */
function edge(T, S, out, { k = 0.2, n = 3, ends = null } = {}) {
  const last = T.length - 1, flat = T.map((_, i) => {
    const a = Math.max(0, i - 1), b = Math.min(last, i + 1), along = unit(sub(lerp(T[b], S[b], 0.5), lerp(T[a], S[a], 0.5))), d = sub(T[i], S[i]);
    const w = d.map((v, q) => v - dot(d, along) * along[q]);            // straight across, also where a mitre ends it aslant
    let m = unit(cross(along, w));
    if (dot(m, out(i)) < 0) m = m.map(v => -v);
    if (ends) m = unit(ends(m, i));
    return { m, w, long: Math.hypot(...w) };
  });
  const rows = T.map((t, i) => span(0, 1, n).map(v => lerp(t, S[i], v).map((c, q) => c + flat[i].m[q] * flat[i].long * k * v * (1 - v))));
  return sheet(rows, (p, i, j) => { const { m, w, long } = flat[i], v = 1 - 2 * j / n; return m.map((c, q) => c + w[q] / long * k * v); }, { uv: (p) => [p[1], p[2]] });
}
/** The same surface mirrored left to right, top to bottom, or both. */
export function mirrored(g, sx, sy) {
  const o = g.clone();
  for (const name of ['position', 'normal']) { const a = o.attributes[name]; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy); }
  if (sx * sy < 0) { const ix = Array.from(o.index.array); for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; o.setIndex(ix); }
  return o;
}

// ---------------------------------------------------------------- heights, as functions of the distance from the middle

const FALL = [Math.hypot(flankX(D.lowFlatY), D.lowFlatY), Math.hypot(flankX(D.lowBendY), D.lowBendY), Math.hypot(D.lugCornerX, D.lugCornerY)];
/** The underside: level to a circle, then falling as a cone, then the lug's nearly level foot (rectback.png shows both
 *  creases as arcs round the middle). The flank's lower edge rounds into it from caseLowZ, 0.13 above. */
export function underZ(r) {
  const bend = D.lowBendZ + RIM_Z / 2;
  if (r <= FALL[0]) return RIM_Z;
  if (r <= FALL[1]) return mix(RIM_Z, bend, (r - FALL[0]) / (FALL[1] - FALL[0]));
  return mix(bend, D.lugLowZ, (r - FALL[1]) / (FALL[2] - FALL[1]));
}
const topAt = (p) => caseTopZ(p[0], p[1]);
/** Normal of a surface of revolution with this slope at p, facing up (1) or down (-1). */
const turned = (slope, up) => (p) => { const r = Math.hypot(p[0], p[1]) || 1; return [-slope * p[0] / r * up, -slope * p[1] / r * up, up]; };
/** The shoulder runs in to here under the bezel, and further in under the four screws, where it is the pockets' floor. */
const shoulderIn = (a) => { const off = Math.abs(a / DEG - 45); return mix(16.9, D.shoulderR - 0.4, clamp((off - 5.6) / 0.8, 0, 1)); };

// ---------------------------------------------------------------- the plan outline of a quarter

/** The walls in order, from (caseHalf, 0) round the lug to (0, gapWallR): { name, pts: [x, y], n: outward normals, edges }. */
function walls(recess) {
  const cx = D.caseHalf - D.flankR, m = (flankX(D.flankTanY) - D.lugCornerX) / (D.lugCornerY - D.flankTanY);
  const side = (y) => (y < D.flankTanY ? unit([flankX(y) - cx, y]) : unit([1, m])), c = [D.lugCornerX, D.lugCornerY], tip = [D.lugGap, D.lugTipY];
  const along = unit([-m, 1]), across = unit([tip[0] - c[0], tip[1] - c[1]]), list = [];
  const yEnd = c[1] - CORNER * along[1], e0 = [c[0] + across[0] * CORNER, c[1] + across[1] * CORNER], e1 = [tip[0] - across[0] * TIP, tip[1] - across[1] * TIP], c0 = [tip[0], tip[1] - TIP];
  const reach = (r, inset, dist = Math.hypot) => root((y) => { const n = side(y); return dist(flankX(y) - n[0] * inset, y - n[1] * inset) - r; }, 9, yEnd);
  const facing = (deg) => root((y) => { const n = side(y); return Math.atan2(y - n[1] * EDGE.top[0], flankX(y) - n[0] * EDGE.top[0]) - deg * DEG; }, 1, yEnd);
  const marks = { crease: reach(D.creaseR, EDGE.top[0], creaseDist), wallCrease: reach(D.creaseR, 0, creaseDist), low1: reach(FALL[0], EDGE.low[0]), low2: reach(FALL[1], EDGE.low[0]) };
  const flat = (from, to, k) => { const d = unit([to[0] - from[0], to[1] - from[1]]); return { pts: span(0, 1, k).map(t => lerp(from, to, t)), n: Array(k + 1).fill([d[1], -d[0]]) }; };
  const y0 = recess ? RECESS.half : 0;
  if (recess) {
    const floor = D.caseHalf - RECESS.depth;
    list.push({ name: 'recess', ...flat([floor, 0], [floor, y0 - RECESS.ramp], 8), top: EDGE.tiny, low: EDGE.tiny });
    list.push({ name: 'recess', ...flat([floor, y0 - RECESS.ramp], [flankX(y0), y0], 1), top: EDGE.tiny, low: EDGE.tiny });
  }
  const ys = sorted(span(y0, D.flankTanY, 26), span(D.flankTanY, marks.wallCrease, 8), span(marks.wallCrease, marks.crease, 3), span(marks.crease, yEnd, 14), marks.low1, marks.low2, [38.6, 39.4].map(facing));
  list.push({ name: 'flank', pts: ys.map(y => [flankX(y), y]), n: ys.map(side), top: EDGE.top, low: EDGE.low });
  list.push({ name: 'corner', ...flat([flankX(yEnd), yEnd], e0, 1), top: [0.1, 0.1], low: EDGE.fineLow });
  list.push({ name: 'end', ...flat(e0, e1, 8), top: EDGE.fine, low: EDGE.fineLow });
  list.push({ name: 'tip', ...flat(e1, c0, 1), top: EDGE.tiny, low: EDGE.tiny });
  // the cheek, its round corner and the round wall are one smooth line
  const o = [D.lugGap - FILLET, Math.sqrt((D.gapWallR + FILLET) ** 2 - (D.lugGap - FILLET) ** 2)], turn = Math.atan2(o[1], o[0]);
  const yk = (r) => Math.sqrt(r * r - (D.lugGap + EDGE.fine[0]) ** 2);
  const cheek = sorted(span(o[1], c0[1], 10), [creaseY(D.lugGap + EDGE.fine[0]), yk(FALL[0]), yk(FALL[1])]).reverse();
  const gap = { name: 'gap', pts: cheek.map(y => [D.lugGap, y]), n: cheek.map(() => [-1, 0]), top: EDGE.fine, low: EDGE.fineLow, corner: cheek.length - 1 };
  for (const a of span(0, Math.PI - turn, 7).slice(1)) { const d = [Math.cos(a), -Math.sin(a)]; gap.pts.push([o[0] + FILLET * d[0], o[1] + FILLET * d[1]]); gap.n.push([-d[0], -d[1]]); }
  for (const a of span(turn, Math.PI / 2, 24).slice(1)) { gap.pts.push(on(D.gapWallR, a)); gap.n.push(on(1, a)); }
  list.push(gap);
  return { list, marks };
}

/** Moves each wall's line in by its edge, mitred where two walls meet, and gives the four lines of heights. */
function edges(list, marks) {
  const cut = (which) => list.map((w, i) => w.pts.map((p, j) => {
    const end = j === 0 ? list[i - 1] : j === w.pts.length - 1 ? list[i + 1] : null, d = w[which][0];
    if (!end) return [p[0] - w.n[j][0] * d, p[1] - w.n[j][1] * d];
    const a = w.n[j], b = j === 0 ? end.n[end.n.length - 1] : end.n[0], e = end[which][0], det = a[0] * b[1] - a[1] * b[0];
    return [p[0] + (-d * b[1] + e * a[1]) / det, p[1] + (-a[0] * e + b[0] * d) / det];
  }));
  // how far the edge comes down the wall: where two walls meet, the larger of the two
  const depth = (which, i, j) => { const w = list[i], o = j === 0 ? list[i - 1] : j === w.pts.length - 1 ? list[i + 1] : null; return Math.max(w[which][1], o ? o[which][1] : 0); };
  const top = cut('top'), low = cut('low');
  list.forEach((w, i) => {
    w.T = top[i].map(p => [...p, topAt(p)]);
    w.U = low[i].map(p => [...p, underZ(Math.hypot(...p))]);
    w.S = w.pts.map((p, j) => [...p, topAt(p) - depth('top', i, j)]);
    w.L = w.pts.map((p, j) => [...p, underZ(Math.hypot(...p)) + depth('low', i, j)]);
  });
  // The flank's top bevel widens towards the crease and on along the lug's face, where it must stay steeper than that face.
  const k = list.findIndex(w => w.name === 'flank'), flank = list[k], c = marks.crease;
  const inside = (p, n) => topAt([p[0] - n[0] * EDGE.top[0], p[1] - n[1] * EDGE.top[0]]);      // the top's height straight in from a point of the wall
  flank.S = flank.pts.map((p, j) => (j ? [...p, inside(p, flank.n[j]) - (p[1] < c ? mix(EDGE.top[1], 0.45, clamp((p[1] - c + 7) / 7, 0, 1) ** 2) : mix(0.45, 0.58, smooth(c, c + 3, p[1])))] : flank.S[0]));
  list[k + 1].S[0] = flank.S[flank.S.length - 1];
}

/** The opening for the back plate on this side (1: 3 o'clock, -1: 9), as points from the x axis round to the y axis. */
function opening(side) {
  const all = backOutline(D.backSeam / 2).map(([x, y]) => [x * side, y]), n = all.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = all[i], q = all[(i + 1) % n];
    if (p[0] > 1e-9 && p[1] > 1e-9) out.push(p);
    for (const c of [0, 1]) if (p[c] * q[c] <= 0 && p[c] !== q[c]) { const h = lerp(p, q, p[c] / (p[c] - q[c])); h[c] = 0; if (h[1 - c] > 0) out.push(h); }   // where it crosses an axis
  }
  const turn = (p) => Math.atan2(p[1], p[0]);
  return out.sort((p, q) => turn(p) - turn(q)).filter((p, i, l) => !i || turn(p) - turn(l[i - 1]) > 1e-6);
}

// ---------------------------------------------------------------- one quarter of the case

/** Returns { brushed, polished, shaded, gap }: lists of geometries for x > 0, y > 0. recess: the side of the crown. */
export function quarter(recess) {
  const out = { brushed: [], polished: [], shaded: [], gap: [] }, { list, marks } = walls(recess);
  edges(list, marks);
  const up = [0, 0, 1], down = [0, 0, -1], find = (name) => list.find(w => w.name === name), flank = find('flank'), gap = find('gap');
  // the halves meet square: on the lines y = 0 and x = 0 a normal has no part across them
  const square = (T) => (m, i) => (T[i][1] < 1e-6 ? [m[0], 0, m[2]] : T[i][0] < 1e-6 ? [0, m[1], m[2]] : m);

  // 1. the walls with the edges above and below them
  for (const w of list) {
    let run = 0; const s = w.pts.map((p, j) => (run += j ? Math.hypot(p[0] - w.pts[j - 1][0], p[1] - w.pts[j - 1][1]) : 0));
    const rows = w.S.map((a, j) => span(0, 1, w.name === 'recess' ? 14 : 4).map(t => lerp(a, w.L[j], t))), uv = (p, i) => [s[i], p[2]];
    if (w.name === 'corner' || w.name === 'tip') out.polished.push(edge([w.S[0], w.L[0]], [w.S[1], w.L[1]], () => [...w.n[0], 0], { k: 0.5, n: 4 }));
    else if (w.name === 'recess') out.shaded.push(sheet(rows, (p, i) => [...w.n[i], 0], { uv, shade: (p) => 0.1 + 0.34 * smooth(2.2, 4.2, Math.hypot(p[1], p[2] - D.crownZ)) }));
    else out.brushed.push(sheet(rows, (p, i) => [...w.n[i], 0], { uv }));
    // the edge over the flank breaks where the crease comes out through it
    const breaks = [0, ...(w === flank ? [marks.crease].map(y => w.pts.findIndex(p => Math.abs(p[1] - y) < 1e-6)) : []), w.pts.length - 1];
    const k = w === flank ? 0.16 : w.name === 'recess' ? 0.15 : 0.5;
    for (let i = 1; i < breaks.length; i++) {
      const T = w.T.slice(breaks[i - 1], breaks[i] + 1), S = w.S.slice(breaks[i - 1], breaks[i] + 1), n = w.n.slice(breaks[i - 1], breaks[i] + 1);
      out.polished.push(edge(T, S, (j) => [...n[j], 1], { k, ends: square(T) }));
    }
    out.polished.push(edge(w.U, w.L, (j) => [...w.n[j], -1], { k: 0.35, ends: square(w.U) }));
  }

  // 2. the top. P: the crease comes out at the flank; K: at the cheek
  const iP = flank.pts.findIndex(p => Math.abs(p[1] - marks.crease) < 1e-6), P = flank.T[iP], aP = Math.atan2(P[1], P[0]), xk = D.lugGap + EDGE.fine[0], cP = Math.atan2(P[1] + D.creaseC, P[0]), cK = Math.acos(xk / D.creaseR);
  const aI = Math.acos(xk / (D.shoulderR - 0.4)), level = turned((D.creaseZ - D.shoulderZ) / (Math.hypot(P[0], P[1]) - D.shoulderR), 1), lean = turned(-D.lugFall, 1), cone = (p) => lean([p[0], p[1] + D.creaseC]);
  const crease = (t) => { const q = on(D.creaseR, mix(cP, cK, t)); return [q[0], q[1] - D.creaseC]; };      // from the flank to the cheek
  // the shoulder is level as far as shoulderR, under the bezel, and then falls a little: a row of points stands on that line
  const shoulderN = (p, i, j) => (j < 3 ? up : level(p)), topZ = (r, x, y) => shoulderTopZ(x, y);
  const ts = (a, b) => { const t = root((v) => Math.hypot(...lerp(a, b, v)) - D.shoulderR, 0, 1); return [0, t / 2, t * 0.97, t, mix(t, 1, 0.33), mix(t, 1, 0.67), 1]; };
  const inner = (a) => on(shoulderIn(a), a), before = list.slice(0, list.indexOf(flank)), after = list.slice(list.indexOf(flank) + 1, -1), foot = gap.corner;
  const rimA = [...before.flatMap(w => w.T.slice(0, -1)), ...flank.T.slice(0, iP + 1)];
  out.brushed.push(sheet(ruled(rimA.map(p => inner(Math.atan2(p[1], p[0]))), rimA, ts, topZ), shoulderN));
  const tb = sorted(span(0, 1, 28), [50.6, 51.4].map(d => (d * DEG - aP) / (aI - aP)));
  out.brushed.push(sheet(ruled(tb.map(t => inner(mix(aP, aI, t))), tb.map(crease), ts, topZ), shoulderN));
  const lengthOf = (line) => { let l = 0; const s = line.map((p, i) => (l += i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0)); return s.map(v => v / l); };
  const wallT = gap.T.slice(foot);
  out.brushed.push(sheet(ruled(lengthOf(wallT).map(t => inner(mix(aI, Math.PI / 2, t))), wallT, ts, topZ), shoulderN));
  const faceT = [...flank.T.slice(iP), ...after.flatMap(w => w.T.slice(1))];
  out.brushed.push(sheet(ruled(lengthOf(faceT).map(crease), faceT, span(0, 1, 10), (r, x, y) => D.creaseZ - D.lugFall * (creaseDist(x, y) - D.creaseR)), cone));

  // 3. the underside: a level rim round the plate, the cone and the foot of the lug, brushed across the lug
  const round = { uv: (p) => { const r = Math.hypot(p[0], p[1]); return [D.gapWallR * Math.atan2(p[1], p[0]), r]; } }, hole = opening(recess ? 1 : -1);
  const iq = [marks.low1, marks.low2].map(y => flank.pts.findIndex(p => Math.abs(p[1] - y) < 1e-6)), aq = iq.map(i => Math.atan2(flank.U[i][1], flank.U[i][0])), aL = [0, 1].map(i => Math.acos((D.lugGap + EDGE.fineLow[0]) / FALL[i]));
  const holeAt = (a) => { for (let i = 1; i < hole.length; i++) { const p = hole[i - 1], q = hole[i], d = on(1, a), s = d[0] * p[1] - d[1] * p[0], e = d[0] * q[1] - d[1] * q[0]; if (s <= 1e-9 && e >= -1e-9) return lerp(p, q, clamp(-s / ((e - s) || 1), 0, 1)); } return hole[hole.length - 1]; };
  const aH = root((a) => (D.lugGap + EDGE.fineLow[0]) - holeAt(a)[0], 0.7, 1.4), corners = hole.map(p => Math.atan2(p[1], p[0]));
  const rimU = [...before.flatMap(w => w.U.slice(0, -1)), ...flank.U.slice(0, iq[0] + 1)], arcU = sorted(span(aq[0], aL[0], 20), corners.map(a => a * aL[0] / aH).filter(a => a > aq[0] && a < aL[0])).slice(1).map(a => on(FALL[0], a));
  const outer = [...rimU, ...arcU], flatZ = () => RIM_Z;
  out.brushed.push(sheet(ruled(outer.map(p => holeAt(Math.atan2(p[1], p[0]) * aH / aL[0])), outer, [0, 0.5, 1], flatZ), () => down, round));
  const wallU = gap.U.slice(foot);
  out.brushed.push(sheet(ruled(lengthOf(wallU).map(t => holeAt(mix(aH, Math.PI / 2, t))), wallU, [0, 0.5, 1], flatZ), () => down, round));
  const slope = (i) => turned((underZ(FALL[i + 1] - 1e-6) - underZ(FALL[i] + 1e-6)) / (FALL[i + 1] - FALL[i]), -1), tl = span(0, 1, 20);
  out.brushed.push(sheet(ruled(tl.map(t => on(FALL[0], mix(aq[0], aL[0], t))), tl.map(t => on(FALL[1], mix(aq[1], aL[1], t))), span(0, 1, 6), underZ), slope(0), round));
  const footU = [...flank.U.slice(iq[1]), ...after.flatMap(w => w.U.slice(1))];
  out.brushed.push(sheet(ruled(lengthOf(footU).map(t => on(FALL[1], mix(aq[1], aL[1], t))), footU, [0, 0.35, 0.7, 1], underZ), slope(1), round));
  // the wall of the plate's opening, and the dark behind the seam. Both are dark: a brushed wall drew a bright line round the
  // plate where the watch has a black one
  out.gap.push(sheet(hole.map(p => [[...p, RIM_Z], [...p, SEAM_DEEP]]), (p) => [-p[0], -p[1], 0], { uv: (p) => [p[0] - p[1], p[2]] }));
  out.gap.push(sheet(hole.map(p => [[...p, SEAM_DEEP - 0.02], [p[0] * 0.9, p[1] * 0.9, SEAM_DEEP - 0.02]]), () => down));

  // 4. dark: the wall that closes the shoulder under the bezel, and the bar's hole in the lug's cheek
  const wa = sorted(span(0, 90, 60), [38.6, 39.4, 50.6, 51.4]).map(d => d * DEG);
  out.gap.push(sheet(wa.map(a => [5.5, 6.35].map(z => [...inner(a), z])), (p) => [p[0], p[1], 0]));
  out.gap.push(sheet(span(0, TAU, 24).map(a => [0, 1].map(r => [D.lugGap - 0.012, BAR.y + BAR.r * r * Math.cos(a), BAR.z + BAR.r * r * Math.sin(a)])), () => [-1, 0, 0]));
  return out;
}

// ---------------------------------------------------------------- the crown

/** The crown in place, its axis along +X and 12 o'clock up: { polished, satin, gap }. */
export function crown() {
  const { root: ROOT, bevel, collarR, sunk, wall, dome, rim } = CROWN, R = D.crownR, F = D.crownFaceR, LONG = D.crownOut - D.crownIn, segs = 420, lip = dome + 0.06;
  // a tooth is broad and flat-topped with sloped, rounded sides; one stands at 12
  const hollow = (a) => { const u = Math.abs((((a / TAU - 0.25) * D.crownTeeth) % 1 + 1.5) % 1 - 0.5) * 2; return smooth(0.32, 0.7, u); };
  const rb = (a) => R - (R - ROOT) * hollow(a), endZ = (r) => LONG - lip - bevel * (r - F) / (R - F), low = 0.12;
  const barrel = (t) => 0.035 * (2 * t - 1) ** 2;                       // the teeth sag this much towards both ends
  const teeth = lathe([span(0, 1, 10).map(t => [R, t * LONG])], { segs, mod: (r, z, a, t) => [rb(a) - barrel(t), mix(low, endZ(rb(a) - barrel(1)), t)] });
  const front = lathe([span(0, 1, 3).map(t => [R - t * 0.1, LONG])], { segs, mod: (r, z, a, t) => { const q = mix(rb(a) - barrel(1), F, t); return [q, endZ(q) + 0.012 * 4 * t * (1 - t)]; } });
  const back = lathe([[[R - 0.12, 0], [R, low]], [[collarR - 0.2, 0], [R - 0.12, 0]]], { segs, mod: (r, z, a) => [r > R - 0.2 ? rb(a) - (R - r) - barrel(0) : r, z] });
  const skirt = lathe([span(0, Math.PI / 2, 6).map(t => [rim + (F - rim) * Math.cos(t), mix(LONG - lip, LONG - dome, Math.sin(t))])], { segs: 160 });
  // The face: a domed mirror with the mark sunk in it; its floor is matt, its edges are bright. The dome is
  // what lets it find a lamp from most sides: the room straight out from 3 o'clock is dark.
  const zf = (x, y) => LONG - dome * (x * x + y * y) / rim ** 2, nf = (p) => [2 * dome * p[0] / rim ** 2, 2 * dome * p[1] / rim ** 2, 1];
  const corners = roundPoly(MARK.map(([x, y, r]) => [x * CROWN.mark, y * CROWN.mark, r * CROWN.mark]), 0, 5), inset = insetPoly(corners, wall);
  // the mark's long sides are cut into short steps, both edges alike, so that its walls follow the dome and leave no slit
  const steps = corners.map((p, i) => { const q = corners[(i + 1) % corners.length]; return Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.35); });
  const stepped = (l) => l.flatMap((p, i) => span(0, 1, steps[i]).slice(0, -1).map(t => lerp(p, l[(i + 1) % l.length], t))), line = stepped(corners), foot = stepped(inset), circle = span(0, TAU, 128).slice(0, -1).map(a => on(rim, a));
  // fine: how often every triangle is cut in four, so that no edge of one shows in the mirror
  const cap = (contour, holes, drop, fine = 0) => {
    const v = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), flat = [contour, ...holes].flat().map(([x, y]) => [x, y]);
    let tris = THREE.ShapeUtils.triangulateShape(v(contour), holes.map(v));
    for (let i = 0; i < fine; i++) {
      const seen = new Map(), half = (a, b) => { const key = a < b ? `${a} ${b}` : `${b} ${a}`; if (!seen.has(key)) { seen.set(key, flat.length); flat.push(lerp(flat[a], flat[b], 0.5)); } return seen.get(key); };
      tris = tris.flatMap(([a, b, c]) => { const d = half(a, b), e = half(b, c), f = half(c, a); return [[a, d, f], [d, b, e], [f, e, c], [d, e, f]]; });
    }
    const pts = flat.map(([x, y]) => [x, y, zf(x, y) - drop]);
    return solid(pts, pts.map(p => unit(nf(p))), pts.map(planar), tris);
  };
  const loop = (l, drop) => [...l, l[0]].map(([x, y]) => [x, y, zf(x, y) - drop]), T = loop(line, 0), S = loop(foot, sunk);
  const sides = edge(T, S, (i) => [S[i][0] - T[i][0], S[i][1] - T[i][1], wall], { k: 0.5 });
  // the collar behind it, in two rings with a dark groove, and a dark ring on the recess's floor about it
  const base = D.caseHalf - RECESS.depth - D.crownIn, collar = lathe([[[collarR, base - 0.05], [collarR + 0.012, base + 0.16], [collarR, base + 0.32]], [[collarR, base + 0.4], [collarR + 0.012, base + 0.52], [collarR, 0.02]]], { segs: 120 });
  const groove = lathe([[[collarR - 0.1, base + 0.3], [collarR - 0.1, base + 0.42]]], { segs: 60 }), ring = lathe([[[collarR + 0.22, base + 0.015], [collarR - 0.1, base + 0.015]]], { segs: 80 });
  const put = (g) => { for (const name of ['position', 'normal']) { const a = g.attributes[name], at = name === 'position'; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); a.setX(i, z + (at ? D.crownIn : 0)); a.setZ(i, (at ? D.crownZ : 0) - x); } } return g; };
  return { polished: [teeth, front, back, skirt, cap(circle, [line], 0, 2), sides, collar].map(put), satin: [cap(foot, [], sunk)].map(put), gap: [groove, ring].map(put) };
}
