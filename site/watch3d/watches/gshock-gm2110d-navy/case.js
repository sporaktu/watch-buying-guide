// The steel cover under the octagon ring, its lug screws and buttons, and the black resin case inside it.
// One quarter is built, 12 to 3 o'clock, and mirrored: the case is the same in all four. FRONT is Casio's front picture, WEBC
// Webchronos' flank picture turned level (crops/side-rot2.png).
//   shoulder  the polished top from the ring's foot out to the flank's edge: a height field S(x, y) with its own exact normals
//   flank     a wall lofted down from the shoulder's edge: ribs, grooves, the cove round the button, the guard
//   lug       a flat brushed plate with the screw, from the first groove to the end; between two of them the lip and the end face
import * as THREE from '../../vendor/three.module.js';
import { lathe, extrude, faceted, merge, BRUSH_TILE, TAU } from '../../kit/geo.js';
import { D, LINK, octagon } from './dims.js';

// NOT IN DIMS: the flank's plan at its upper edge (u) and lower down (l), read off FRONT. The left and the right silhouette of one point
// give both its x and its height, a point sliding 0.255 mm to the right for each mm it lies lower. q: length of the bend. [R] 0.2
const PLAN = [
  { u: [15.1, 18.45], l: [15.1, 18.45], q: 0.15 },     // the lug's corner
  { u: [14.3, 17.37], l: [14.7, 17.55], q: 0.25 },    // groove
  { u: [15.25, 16.33], l: [15.5, 16.6], q: 0.22 },
  { u: [16.5, 16.92], l: [16.5, 16.92], q: 0.4 },   // rib
  { u: [17.5, 15.5], l: [17.5, 15.5], q: 0.25 },
  { u: [16.72, 14.7], l: [17.15, 14.8], q: 0.25 },      // groove
  { u: [17.7, 13.52], l: [17.95, 13.75], q: 0.22 },
  { u: [18.93, 14.02], l: [18.93, 14.02], q: 0.4 },     // rib beside the button; then the cove, as two cubics
  { u: [19.93, 12.65], l: [19.93, 12.65], q: 0.27, uh: [[20.0, 10.6], [20.9, 8.45]], lh: [[18.7, 11.3], [20.2, 8.6]] },
  { u: [22.0, 5.55], l: [22.0, 5.55], q: 0.24, uh: [[22.13, 3.6], [D.guardX, 1.8]], lh: [[22.13, 3.6], [D.guardX, 1.8]] },
  { u: [D.guardX, 0], l: [D.guardX, 0], q: 0 },
];
const COVE = 8;                                    // the segment of PLAN that sweeps round the button
const RIM = 0.7;                                   // NOT IN DIMS: lower edge of the ribs [R] WEBC
const EDGE = 0.14, FOOT = 0.14;                    // chamfers at the top and the foot of the ribs [E]
const G = { top: 0.45, foot: 0.65, rim: 0.25 };    // NOT IN DIMS: the guard's wide chamfers and lower edge [R] WEBC
const TILT = 28.4 * Math.PI / 180;                 // NOT IN DIMS: the buttons point this far toward 12 and 6 [R] FRONT, both rims of B
const BUTTON = [20.75, 9.72];                      // NOT IN DIMS: middle of a button's face in plan [R] FRONT
const HOLE = 2.45, LIP = 0.13;                     // the hole round a button, open below, and its polished edge [R] WEBC
const GROOVE = 23.6;                               // NOT IN DIMS: y where the slope ends at the groove line [R] FRONT
const CUT = 0.12;                                  // chamfer round the lug's plate [E]
const SCREW = { y: 20.5, head: 1.45, well: 1.6 };    // NOT IN DIMS: the lug screw stands clear of the groove's corner; the head is 2.9 across [R] FRONT, WEBC
const TIP = [[22.1, 0.99], [21.7, 0.6], [21.1, 0.02], [19.6, 0.02], [18.75, 0.5]];   // NOT IN DIMS: (y, z) of the lug's lower corner [R] WEBC

const lerp = (a, b, t) => a + (b - a) * t, mix = (p, q, t) => p.map((v, i) => lerp(v, q[i], t));
const ease = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const steps = (n, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

/** A surface over the parameters I x J. Normals by second-order differences, also at the borders, so that two patches that run on
 *  into each other agree and two that meet at an edge do not. out: a direction the surface faces. */
function patch(I, J, pos, { out, uv = null, normal = null }) {
  const ni = I.length, nj = J.length, P = [], N = [], T = [], index = [];
  for (const i of I) for (const j of J) P.push(pos(i, j));
  const slope = (X, k, at) => {
    const n = X.length;
    if (n === 2) return mix(at(0), at(1), 1).map((v, c) => (v - at(0)[c]) / (X[1] - X[0]));
    const m = Math.min(n - 2, Math.max(1, k)), a = X[m - 1], b = X[m], c = X[m + 1], x = X[k];
    const w = [(2 * x - b - c) / ((a - b) * (a - c)), (2 * x - a - c) / ((b - a) * (b - c)), (2 * x - a - b) / ((c - a) * (c - b))];
    return at(m).map((v, q) => w[0] * at(m - 1)[q] + w[1] * v + w[2] * at(m + 1)[q]);
  };
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    N.push(normal ? normal(P[i * nj + j], I[i], J[j]) : unit(cross(slope(I, i, k => P[k * nj + j]), slope(J, j, k => P[i * nj + k]))));
    T.push(uv ? uv(P[i * nj + j]) : [0, 0]);
  }
  const mid = Math.floor(ni / 2) * nj + Math.floor(nj / 2);
  if (!normal && dot(N[mid], out) < 0) for (const n of N) for (let k = 0; k < 3; k++) n[k] = -n[k];
  let agree = 0;    // the winding follows the normals
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
    const p = i * nj + j, e = P[p], less = q => q.map((v, k) => v - e[k]);
    agree += dot(cross(less(P[p + nj]), less(P[p + 1])), N[p]);
  }
  const flip = agree < 0;
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
    const p = i * nj + j, q = p + nj;
    index.push(...(flip ? [p, p + 1, q, q, p + 1, q + 1] : [p, q, p + 1, q, q + 1, p + 1]));
  }
  return geometry(P, N, T, index);
}
function geometry(P, N, T, index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(T.flat(), 2));
  g.setIndex(index);
  return g;
}
/** The same part in another quarter, wound the right way round again. */
function mirrored(g, sx, sy) {
  const m = g.clone(), ix = m.index.array;
  for (const name of ['position', 'normal']) { const a = m.attributes[name]; for (let i = 0; i < a.count; i++) { a.setX(i, a.getX(i) * sx); a.setY(i, a.getY(i) * sy); } }
  if (sx * sy < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  return m;
}
/** A flat face from outlines in a plane: rings of [a, b], place(a, b) their points. The first ring is the outside, the others holes. */
function flat(rings, place, out, uv) {
  const V = rings.map(r => r.map(p => new THREE.Vector2(...p))), all = rings.flat(), P = all.map(p => place(...p));
  const index = THREE.ShapeUtils.triangulateShape(V[0], V.slice(1)).flatMap(([a, b, c]) => {
    const n = cross(P[b].map((v, k) => v - P[a][k]), P[c].map((v, k) => v - P[a][k]));
    return dot(n, out) > 0 ? [a, b, c] : [a, c, b];
  });
  return geometry(P, P.map(() => out), P.map(uv || (() => [0, 0])), index);
}

// --- the shoulder's height field, by the distance from the ring's foot
const FOOTLINE = (() => {
  const P = octagon(D.ringCorners, { n: 90, nc: 30 }).filter(p => p[0] > -4 && p[1] > -4).sort((a, b) => Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]));
  const N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; return unit([-(b[1] - a[1]), b[0] - a[0]]); });
  return { P, N };
})();
const footAt = (s) => { const i = Math.min(FOOTLINE.P.length - 2, Math.floor(s)); return mix(FOOTLINE.P[i], FOOTLINE.P[i + 1], s - i); };
function nearFoot([x, y]) {
  const { P, N } = FOOTLINE;
  let best = Infinity, s = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], dx = P[i + 1][0] - a[0], dy = P[i + 1][1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
    const e = (x - a[0] - dx * t) ** 2 + (y - a[1] - dy * t) ** 2;
    if (e < best) { best = e; s = i + t; }
  }
  const i = Math.min(P.length - 2, Math.floor(s)), n = unit(mix(N[i], N[i + 1], s - i)), f = footAt(s);
  return { s, n, d: (x - f[0]) * n[0] + (y - f[1]) * n[1] };
}
// NOT IN DIMS: how far the shoulder has fallen at a distance d. At the flanks 1.1 at 1.75 and 2.4 at 3.5 [R] FRONT's two silhouettes; at 12
// it leaves the ring at 30 degrees and rolls over toward the groove [R] the dark band on FRONT, WEBC.
const fallSide = d => 0.55 * d + 0.04 * d * d, roll = d => Math.min(1, Math.max(0, (d - 1) / 2));
const fallEnd = d => 0.577 * d + 1.3 * (2 * (roll(d) ** 3 - roll(d) ** 4 / 2) + Math.max(0, d - 3));
// The three sides of the foot as circles through their corners. The distance is a soft maximum of theirs, softer further out, so that
// the slope at 12 turns into the diagonal's in one broad sweep, as on FRONT.
const SIDES = (() => {
  const [a, b] = D.ringCorners, arc = (p, q, bow) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l], R = (l * l / 4 + bow ** 2) / (2 * bow), m = mix(p, q, 0.5);
    return { c: [m[0] - n[0] * (R - bow), m[1] - n[1] * (R - bow)], R };
  };
  return [arc([-a[0], a[1]], a, D.bow[1]), arc(a, b, D.bow[0]), arc(b, [b[0], -b[1]], D.bow[3])];
})();
function S([x, y]) {
  const d = SIDES.map(({ c, R }) => Math.hypot(x - c[0], y - c[1]) - R), most = Math.max(...d);
  const soft = k => k * Math.log(d.reduce((t, v) => t + Math.exp((v - most) / k), 0)) + most;
  const k = 0.115 + 0.14 * Math.max(0, soft(0.115)), all = soft(k);
  return D.ringZ - lerp(fallSide(all), fallEnd(all), Math.exp((d[0] - all) / k));
}
function shoulderNormal([x, y]) {
  const h = 0.002;
  return unit([(S([x - h, y]) - S([x + h, y])) / (2 * h), (S([x, y - h]) - S([x, y + h])) / (2 * h), 1]);
}

// --- the plan as segments, each a pair of Bezier curves (upper, lower) with a common parameter
const bez = (C, t) => { let p = C; while (p.length > 1) p = p.slice(1).map((q, i) => mix(p[i], q, t)); return p[0]; };
const side = (C, t) => { const n = C.length - 1, d = bez(C.slice(1).map((q, i) => [n * (q[0] - C[i][0]), n * (q[1] - C[i][1])]), t); return unit([-d[1], d[0]]); };
const LUGLINE = [[D.lugHalf, D.lugEndY], PLAN[0].u];    // the lug's flat flank in plan
const SEGMENTS = (() => {
  const list = [], from = {};
  PLAN.forEach((v, i) => {
    const bend = {};
    for (const k of ['u', 'l']) {
      const before = i ? PLAN[i - 1] : null, after = PLAN[i + 1], h = before && before[k + 'h'];
      const pin = h ? h[1] : before ? before[k] : LUGLINE[0], toward = v[k + 'h'] ? v[k + 'h'][0] : after ? after[k] : null;
      const off = (q) => { const e = unit([q[0] - v[k][0], q[1] - v[k][1]]); return [v[k][0] + e[0] * v.q, v[k][1] + e[1] * v.q]; };
      const a = off(pin), b = toward ? off(toward) : v[k];
      if (i) (list[list.length - 1].next ||= {})[k] = h ? [from[k], ...h, a] : [from[k], a];
      bend[k] = [a, v[k], b]; from[k] = b;
    }
    if (i) { const r = list[list.length - 1].next; list.push({ ...r, at: i - 1, n: i - 1 === COVE ? 24 : i - 1 > COVE ? 14 : 5 }); }
    if (v.q) list.push({ ...bend, at: i, bend: true, n: 8 });
  });
  return list;
})();
function section(g, t) {
  const k = g.at > COVE ? 1 : g.at === COVE && !g.bend ? t : 0, u = bez(g.u, t), l = bez(g.l, t), mu = side(g.u, t), ml = side(g.l, t);
  const top = lerp(EDGE, G.top, k ** 4), foot = lerp(FOOT, G.foot, k), rim = lerp(RIM, G.rim, k), a = [u[0] - mu[0] * top, u[1] - mu[1] * top], za = S(a);
  const z0 = za - top, deep = 1 + (g.at === COVE && !g.bend ? 0.9 * Math.sin(Math.PI * t) ** 2 : 0);
  const wall = (z) => { const v = Math.min(1, Math.max(0, (z0 - z) / deep)); return [...mix(u, l, 1 - (1 - v) ** 2), z]; };
  return { a: [...a, za], z0, z1: z0 - deep, z2: rim + foot, wall, m: ml, sole: [l[0] - ml[0] * foot, l[1] - ml[1] * foot, rim] };
}

const wallNormal = (g, t, z) => {
  const h = 1e-3, a = section(g, t - h).wall(z), b = section(g, t + h).wall(z), s = section(g, t), c = s.wall(z - h), d = s.wall(z + h);
  return unit(cross(d.map((v, i) => v - c[i]), b.map((v, i) => v - a[i])));
};

// --- a button's own axes: out along it, across it (toward the guard)
const AXIS = [Math.cos(TILT), Math.sin(TILT), 0], ACROSS = [Math.sin(TILT), -Math.cos(TILT), 0], FACE = [...BUTTON, D.buttonZ];
const reach = p => (p[0] - FACE[0]) * ACROSS[0] + (p[1] - FACE[1]) * ACROSS[1];
const slotAt = (g, across, z) => { let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (reach(section(g, m).wall(z)) < across) a = m; else b = m; } return (a + b) / 2; };

const lugX = y => lerp(LUGLINE[0][0], LUGLINE[1][0], (D.lugEndY - y) / (D.lugEndY - LUGLINE[1][1]));
const LUGN = side(LUGLINE, 0), OUT = [...LUGN, 0];
const grainUp = p => [p[2] / BRUSH_TILE, (p[1] - p[0] * 0.5) / BRUSH_TILE];

function quarter() {
  const steel = [], brushed = [], resin = [], edge = [];    // edge: runs of points along the shoulder's outer edge, in order
  const skirt = (T, at, out) => steel.push(patch(T, [0, 1], (t, j) => at(t)[j], { out }));

  // the flank
  for (const g of SEGMENTS) {
    const runs = [], R = HOLE + LIP, arch = a => D.buttonZ + R * Math.sin(a);
    if (g.at === COVE && !g.bend) {
      const angles = steps(30, 0, Math.PI), T = angles.map(a => slotAt(g, -R * Math.cos(a), arch(a)));
      runs.push({ T: steps(4, 0, T[0]) }, { T, low: T.map((_, i) => arch(angles[i])) }, { T: steps(8, T[30], 1) });
      // the hole's edge: up one side, over, down the other; a chamfer, then the wall in to the resin
      const E = [...steps(5, RIM + FOOT, D.buttonZ).slice(0, -1).map(z => [T[0], z, -1, 0]), ...angles.map((a, i) => [T[i], arch(a), -Math.cos(a), Math.sin(a)]),
        ...steps(5, D.buttonZ, G.rim + G.foot).slice(1).map(z => [T[30], z, 1, 0])].map(([t, z, c, s]) => ({ p: section(g, t).wall(z), c, s }));
      const rim = ({ p, c, s }, inward, back) => p.map((v, k) => v - (k < 2 ? ACROSS[k] * c : s) * inward - AXIS[k] * back);
      steel.push(patch(E.map((_, i) => i), [0, 1], (i, j) => rim(E[i], LIP * j, LIP * j), { out: [AXIS[0], AXIS[1], -1] }),
        patch(E.map((_, i) => i), [0, 1], (i, j) => rim(E[i], LIP, LIP + 1.7 * j), { out: [0, 0, -1] }));
    } else runs.push({ T: steps(g.n) });
    for (const { T, low } of runs) {
      const C = new Map(T.map((t, i) => [t, { ...section(g, t), low: low && low[i] }])), mid = C.get(T[T.length >> 1]), out = [...mid.m, 0], list = g.at > COVE && !g.bend ? brushed : steel;
      edge.push(T.map(t => C.get(t).a));
      skirt(T, (t) => { const c = C.get(t); return [c.a, c.wall(c.z0)]; }, [...mid.m, 1]);
      const faces = (J, z) => list.push(patch(T, J, (t, j) => { const c = C.get(t); return c.wall(z(c, j)); }, { out, uv: grainUp, normal: (p, t) => wallNormal(g, t, p[2]) }));
      const knee = c => (low ? Math.max(c.z1, c.low) : c.z1);
      faces(steps(7), (c, j) => lerp(c.z0, knee(c), j));
      faces([0, 1], (c, j) => lerp(knee(c), low ? c.low : c.z2, j));
      if (low) continue;
      skirt(T, (t) => { const c = C.get(t); return [c.wall(c.z2), c.sole]; }, [...mid.m, -1]);
      skirt(T, (t) => { const c = C.get(t), f = nearFoot(c.sole), q = footAt(f.s); return [c.sole, [q[0] - f.n[0] * 1.1, q[1] - f.n[1] * 1.1, c.sole[2]]]; }, [0, 0, -1]);
    }
  }

  // the lip past the groove line and the end face, across the watch from the middle to the plate's chamfer. Rows are runs of (y, z).
  const back = y => lugX(y) - CUT / LUGN[0], start = lugX(SEGMENTS[0].u[0][1]) - LUGN[0] * CUT, y0 = SEGMENTS[0].u[0][1] - LUGN[1] * CUT;
  const lip = (z0) => {
    const curve = steps(12).map(t => bez([[23.9, z0 - 0.17], [24.35, z0 - 0.17 - (z0 - 3.42) * 0.15], [D.lugEndY, lerp(3.25, z0, 0.5)], [D.lugEndY, 3.25]], t));
    return [[[GROOVE, z0], [GROOVE + 0.07, z0 - 0.1]], [[GROOVE + 0.07, z0 - 0.1], [GROOVE + 0.09, z0 - 0.42]], [[GROOVE + 0.09, z0 - 0.42], [GROOVE + 0.2, z0 - 0.45]],
      [[GROOVE + 0.2, z0 - 0.45], [GROOVE + 0.23, z0 - 0.23]], [[GROOVE + 0.23, z0 - 0.23], curve[0]], curve,
      [[D.lugEndY, 3.25], [D.lugEndY - 0.1, 3.05]], [[D.lugEndY - 0.1, 3.05], TIP[0]], [TIP[0], TIP[1]]];
  };
  const X = steps(26), Z0 = new Map(X.map(t => [t, S([t * back(GROOVE), GROOVE])]));
  const facing = [[0, 1, 1], [0, 1, 0], [0, 0, 1], [0, -1, 0], [0, 1, 1], [0, 1, 1], [0, 1, -1], [0, 1, -1], [0, 1, -1]];
  lip(0).forEach((run, r) => steel.push(patch(X, run.map((_, k) => k), (t, k) => { const [y, z] = lip(Z0.get(t))[r][k]; return [t * back(y), y, z]; }, { out: facing[r] })));
  edge.unshift(X.map(t => [t * back(GROOVE), GROOVE, Z0.get(t)]),
    steps(16).map((t) => { const y = lerp(GROOVE, y0, t), p = [lerp(back(GROOVE), start, t), y]; return [...p, S(p)]; }));

  // the shoulder: from each point of its edge straight in to the ring's foot
  let s = 0;
  for (const run of edge) {
    const F = run.map((p) => { s = Math.max(s, nearFoot(p).s); return p[0] === 0 ? [0, footAt(nearFoot(p).s)[1]] : footAt(s); });
    steel.push(patch(run.map((_, i) => i), steps(run === edge[0] || run === edge[1] ? 22 : 10), (i, t) => { const p = mix(F[i], run[i], t); return [...p, S(p)]; }, { out: [0, 0, 1], normal: shoulderNormal }));
  }

  // the lug's plate, in its own plane: a along it from the end, z up. Its outline from the groove's corner round to the same corner
  const ze = S([back(GROOVE), GROOVE]), rows = lip(ze), len = p => (D.lugEndY - p[0]) / LUGN[0];
  const top = steps(18).map((t) => { const y = lerp(y0, GROOVE, t); return [y, S([lerp(start, back(GROOVE), t), y])]; });
  const outline = [...top, ...rows[5], [D.lugEndY - 0.1, 3.05], ...TIP, [y0, RIM]].map(p => [len(p), p[1]]);
  const place = deep => (a, z) => { const y = D.lugEndY - a * LUGN[0]; return [lugX(y) - LUGN[0] * deep, y - LUGN[1] * deep, z]; };
  const shift = CUT * LUGN[1] / LUGN[0];    // the chamfer's back row lies this much further from the end when seen in the plate's plane
  const inner = outline.map((p, i) => {
    const a = outline[i - 1], b = outline[i + 1], e = a && unit([p[0] - a[0], p[1] - a[1]]), f = b && unit([b[0] - p[0], b[1] - p[1]]);
    if (!a || !b) return [len([SEGMENTS[0].u[0][1]]), p[1] + (a ? 1 : -1) * (a ? FOOT : EDGE)];
    const k = CUT / (1 + dot(e, f));
    return [p[0] - (e[1] + f[1]) * k, p[1] + (e[0] + f[0]) * k];
  });
  if ((outline[5][0] - outline[4][0]) > 0) throw new Error('the lug plate runs the wrong way round');
  const screw = [len([SCREW.y]), D.screwZ], round = (r, n = 56) => steps(n - 1, 0, TAU * (n - 1) / n).map(a => [screw[0] + r * Math.cos(a), screw[1] + r * Math.sin(a)]);
  const HOLE_R = SCREW.well, RIM_R = HOLE_R + 0.1, grain = p => [p[2] / BRUSH_TILE, len([p[1]]) / BRUSH_TILE];
  brushed.push(flat([inner, round(RIM_R)], place(0), OUT, grain));
  let from = 0;                                                                      // chamfer strips, cut where the outline turns a corner
  for (let i = 1; i < outline.length; i++) {
    const a = outline[i - 1], p = outline[i], b = outline[i + 1];
    if (b && dot(unit([p[0] - a[0], p[1] - a[1]]), unit([b[0] - p[0], b[1] - p[1]])) > 0.97) continue;
    const m = outline[(from + i) >> 1], o = place(0)(m[0], m[1]), c = place(0)(4.5, 3), span = steps(i - from, from, i);
    const row = (k, j) => { const q = j ? outline[k] : inner[k]; return j ? place(CUT)(q[0] - shift, q[1]) : place(0)(...q); };
    steel.push(patch(span, [0, 1], row, { out: unit([o[0] - c[0] + LUGN[0] * 3, o[1] - c[1] + LUGN[1] * 3, o[2] - c[2]]) }));
    if (from >= outline.length - 6) steel.push(patch(span, [0, 1], (k, j) => row(k, 1).map((v, q) => v - OUT[q] * 1.7 * j), { out: [0, 0, -1] }));
    from = i;
  }

  // the lug's screw: a polished rim, a dark well, a button head with a hexagon socket
  const ring = (r0, d0, r1, d1, n = 56) => patch(steps(n, 0, TAU), [0, 1], (a, j) => place(lerp(d0, d1, j))(screw[0] + lerp(r0, r1, j) * Math.cos(a), screw[1] + lerp(r0, r1, j) * Math.sin(a)), { out: OUT, uv: grain });
  const tube = (g) => { const p = g.attributes.position, n = g.attributes.normal, c = place(0)(...screw);   // a wall seen from inside: turn it to its middle
    if ((p.getY(0) - c[1]) * n.getY(0) + (p.getZ(0) - c[2]) * n.getZ(0) > 0) { for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; g.index.array.reverse(); } return g; };
  steel.push(ring(RIM_R, 0, HOLE_R, 0.13), tube(ring(HOLE_R, 0.13, HOLE_R - 0.005, 0.7)));
  resin.push(flat([round(HOLE_R)], place(0.7), OUT));
  const head = SCREW.head, HEX = 0.56, hex = a => HEX / Math.cos(((a % (TAU / 6)) + TAU / 6) % (TAU / 6) - TAU / 12);
  steel.push(patch(steps(56, 0, TAU), steps(5), (a, j) => { const f = j * Math.PI / 2, r = head - 0.16 + 0.16 * Math.sin(f); return place(0.04 + 0.16 * (1 - Math.cos(f)))(screw[0] + r * Math.cos(a), screw[1] + r * Math.sin(a)); }, { out: OUT }),
    patch(steps(56, 0, TAU), [0, 1], (a, j) => place(lerp(0.2, 0.7, j))(screw[0] + head * Math.cos(a), screw[1] + head * Math.sin(a)), { out: [0, 1, 0] }));
  const cell = [];
  for (let k = 0; k < 6; k++) {
    const A = steps(8, k * TAU / 6, (k + 1) * TAU / 6 - 1e-6), at = (r, d) => a => place(d)(screw[0] + r(a) * Math.cos(a), screw[1] + r(a) * Math.sin(a)), h = grow => a => hex(a) * grow;
    brushed.push(patch(A, [0, 1], (a, j) => (j ? at(() => head - 0.16, 0.04) : at(h(1.12), 0.04))(a), { out: OUT, uv: grain }));
    cell.push(patch(A, [0, 1], (a, j) => (j ? at(h(1), 0.1) : at(h(1.12), 0.04))(a), { out: OUT }));
    const c = place(0.3)(...screw), w = at(h(1), 0.3)(A[4]);
    cell.push(patch(A, [0, 1], (a, j) => at(h(1), j ? 0.6 : 0.1)(a), { out: c.map((v, q) => v - w[q]) }), patch(A, [0, 1], (a, j) => (j ? at(h(1), 0.6) : at(() => 0.001, 0.66))(a), { out: OUT }));
  }
  steel.push(...cell);
  return { steel: merge(steel), brushed: merge(brushed), resin: merge(resin) };
}

/** A button about its own middle: a fine-turned face, a polished rim, a plain shaft. Quarter 12 to 3. */
const MIDDLE = 0.7;    // the middle lies this far behind the face
function button() {
  const r = D.buttonR, c = 0.17, f = MIDDLE;
  const turn = new THREE.Matrix4().makeBasis(new THREE.Vector3(...ACROSS), new THREE.Vector3(0, 0, 1), new THREE.Vector3(...AXIS));
  if (turn.determinant() < 0) turn.makeBasis(new THREE.Vector3(...ACROSS).negate(), new THREE.Vector3(0, 0, 1), new THREE.Vector3(...AXIS));
  const face = lathe([[[r - c, f], [0.001, f]]], { segs: 72 }), p = face.attributes.position;
  for (let i = 0; i < p.count; i++) face.attributes.uv.setXY(i, p.getY(i) / BRUSH_TILE, p.getX(i) / BRUSH_TILE);
  return { face: face.applyMatrix4(turn), rim: lathe([[[r, f - 2.6], [r, f - c]], [[r, f - c], [r - c, f]]], { segs: 72 }).applyMatrix4(turn) };
}

/** The resin case, whole: wall, lower face round the steel back, the round opening for the dial, and the blocks under the lugs. */
function resinCase() {
  const low = D.plateZ + 0.12, R = D.glassR + 0.4, line = octagon(D.ringCorners, { grow: -0.2, n: 16, nc: 5 }), n = line.length;
  const hole = octagon(D.ringCorners, { grow: -1.7, n: 16, nc: 5 }).map(([x, y]) => [Math.min(15.8, Math.max(-15.8, x)), Math.min(16.8, Math.max(-16.8, y))]);
  const round = line.map(([x, y]) => { const l = Math.hypot(x, y); return [x / l * R, y / l * R]; });
  const rows = [[round, D.ringZ - 0.05], [line, D.ringZ - 0.05], [line, low + 0.2], [line.map(([x, y]) => [x * 0.99, y * 0.99]), low], [hole, low], [hole, 5], [round, 5], [round, D.ringZ - 0.05]];
  const P = [], quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let r = 1; r < rows.length; r++) for (let i = 0; i < n; i++) {
    const [A, za] = rows[r - 1], [B, zb] = rows[r], k = (i + 1) % n;
    quad([...A[i], za], [...B[i], zb], [...B[k], zb], [...A[k], za]);
  }
  const shell = new THREE.BufferGeometry();
  shell.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  shell.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  shell.computeVertexNormals();
  // under the lugs: a tongue in the middle that runs down inside the end link, and a lower block to each side [R] WEBC and ABTW backs.
  const c = Math.cos(D.linkHeading), s = Math.sin(D.linkHeading), under = [LINK.top[0] - LINK.out[0] * D.linkThick, LINK.top[1] - LINK.out[1] * D.linkThick];
  const beside = (along, gap) => [under[0] + c * along - LINK.out[0] * gap, under[1] + s * along - LINK.out[1] * gap];   // a point under the end link
  const tongue = [[17, low], [19.6, low - 0.12], [21.6, low - 0.6], beside(4.7, 0.9), beside(5.4, 0.45), beside(5.5, -1.95), beside(0.3, -1.95), [21.6, 2.6], [17, 2.6]];   // it fills the bay under the end link
  const block = [[17, low + 0.3], [20.9, low + 0.3], beside(0.6, 0.45), beside(-0.3, 0.25), [21.6, 2.6], [17, 2.6]];
  const blocks = [];
  for (const [profile, x, w] of [[tongue, 0, 16.1], [block, 10.1, 4.7], [block, -10.1, 4.7]]) {
    const { skin, capA, capB } = extrude(profile, w, { edge: 0.12, center: x });
    for (const g of [skin, capA, capB]) { const f = faceted(g); blocks.push(f, f.clone().rotateZ(Math.PI)); }
  }
  return merge([shell, ...blocks]);
}

export async function buildCase({ F, report }) {
  const group = new THREE.Group(), Q = quarter(), dark = F.resin.clone(), buttons = {};
  dark.side = THREE.DoubleSide;    // the case's wall is one sheet, seen from both sides
  const four = [[1, 1], [-1, 1], [1, -1], [-1, -1]], whole = g => merge(four.map(([x, y]) => mirrored(g, x, y)));
  const add = (name, g, m) => { const o = new THREE.Mesh(g, m); o.name = name; group.add(o); return o; };
  // the strip that carries the shoulder's edge in under the ring
  const loop = octagon(D.ringCorners, { n: 40, nc: 10 }), inside = octagon(D.ringCorners, { grow: -0.4, n: 40, nc: 10 });
  const under = patch(steps(loop.length, 0, loop.length), [0, 1], (i, j) => [...(j ? inside : loop)[i % loop.length], D.ringZ - 0.03 * j], { out: [0, 0, 1], normal: () => [0, 0, 1] });
  add('cover', merge([whole(Q.steel), under]), F.steel);
  add('flanks', whole(Q.brushed), F.brushed);
  add('wells', whole(Q.resin), F.resin);
  add('resin', resinCase(), dark);
  const { face, rim } = button();
  for (const [key, sx, sy] of [['A', -1, 1], ['B', 1, 1], ['C', -1, -1], ['D', 1, -1]]) {
    const object = new THREE.Group(), axis = [AXIS[0] * sx, AXIS[1] * sy, 0];
    object.add(new THREE.Mesh(mirrored(face, sx, sy), F.brushed), new THREE.Mesh(mirrored(rim, sx, sy), F.steel));
    object.position.set((FACE[0] - AXIS[0] * MIDDLE) * sx, (FACE[1] - AXIS[1] * MIDDLE) * sy, FACE[2]);
    group.add(object);
    buttons[key] = { object, axis };
  }
  const box = new THREE.Box3().setFromBufferAttribute(group.getObjectByName('cover').geometry.attributes.position);
  if (report && (Math.abs(box.max.x - D.guardX) > 0.02 || Math.abs(box.max.y - D.lugEndY) > 0.02)) report.warnings.push(`case: the cover measures ${(2 * box.max.x).toFixed(2)} x ${(2 * box.max.y).toFixed(2)}`);
  return { group, buttons, dispose: () => dark.dispose() };
}
