// The surfaces of the Essence's bracelet: a bar of a link, a slotted screw, and the sheets the end link is made of.
// bracelet.js says where they go. Everything is laid out flat, as (x, s, h): x across the bracelet, s along it from screw 0,
// h out from the line through the screws; band.js's line bends it round the wrist. So a bar is a rounded block here, and its
// outer face, its bevel and its flank follow the one smooth band whatever the drape.
//
// A bar's edges, from its pictures (Fratello 4 and 9, aBlogtoWatch 17): the outer face is flat and ends in a roll at each
// short end, with a fine crease where the flat stops. The rolls are satin, softer than the bevel: they mirror nothing sharply. The outer bars' long outer edge is cut by a flat polished
// facet at 45 degrees, which the rolls cut to a trapezium. The flank below is flat and brushed.
//
// Normals are given, never averaged from the triangles: flats stay flat and rolls round. A triangle is turned to agree with
// its normals, so no face can come out the wrong way round.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';

export const EASE = 0.045;        // the small eased edge everywhere
const F45 = Math.SQRT1_2;
const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
const blend = (a, b, t) => unit([mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]);

/** Collects sheets by finish: brush and polish carry a grey (shade in the gaps), satin and gap do not need one. */
export class Sheets {
  constructor() { this.by = {}; }
  bin(key) { return this.by[key] || (this.by[key] = { P: [], N: [], U: [], C: [], I: [] }); }
  /** v: { p, n, uv, g } */
  add(b, v) { b.P.push(...v.p); b.N.push(...v.n); b.U.push(...(v.uv || [0, 0])); const g = v.g ?? 1; b.C.push(g, g, g); return b.P.length / 3 - 1; }
  tri(b, i, j, k) {
    const P = b.P, N = b.N, a = i * 3, c = j * 3, d = k * 3;
    const ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (Math.hypot(x, y, z) < 1e-7) return;
    const s = x * (N[a] + N[c] + N[d]) + y * (N[a + 1] + N[c + 1] + N[d + 1]) + z * (N[a + 2] + N[c + 2] + N[d + 2]);
    if (s >= 0) b.I.push(i, j, k); else b.I.push(i, k, j);
  }
  /** A sheet of ni by nj points; f(i, j) gives a vertex. */
  grid(key, ni, nj, f) {
    const b = this.bin(key), at = [];
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) at.push(this.add(b, f(i, j)));
    for (let i = 0; i + 1 < ni; i++) for (let j = 0; j + 1 < nj; j++) { const a = at[i * nj + j], c = at[(i + 1) * nj + j], d = at[(i + 1) * nj + j + 1], e = at[i * nj + j + 1]; this.tri(b, a, c, d); this.tri(b, a, d, e); }
  }
  /** A flat face with holes: contour and holes are [a, b] points, f turns one into a vertex. */
  face(key, contour, holes, f) {
    const V = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), b = this.bin(key), all = [...contour, ...holes.flat()], at = all.map(p => this.add(b, f(p)));
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(V(contour), holes.map(V))) this.tri(b, at[i], at[j], at[k]);
  }
  /** One geometry a finish. */
  geometries() {
    const out = {};
    for (const [key, b] of Object.entries(this.by)) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.U, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.C, 3));
      g.setIndex(b.I);
      out[key] = g;
    }
    return out;
  }
}

/** The bent frame: at(x, s, h) a point and dir(s, [x, s, h]) a direction, both in the watch's axes. */
export function bend(line) {
  const seen = new Map(), f = (s) => { let q = seen.get(s); if (!q) { q = line(s); seen.set(s, q); } return q; };
  return {
    at: (x, s, h) => { const { P, N } = f(s); return [x, P[0] + N[0] * h, P[1] + N[1] * h]; },
    dir: (s, [x, t, h]) => { const { N } = f(s); return [x, N[1] * t + N[0] * h, -N[0] * t + N[1] * h]; },
  };
}

// How much of the room a face between two links still sees, by its depth under the outer face.
const DEEP = 0.07, inGap = (d) => mix(1, DEEP, smooth(d / 1.3));

/** A roll of radius r that starts at a crease, tilted by the angle `crease` to the outer face, and ends upright: how far it
 *  reaches along the bracelet, how deep it goes, and the tilt of its face at a depth. */
export const lipOf = ({ r, crease }) => ({ along: r * (1 - Math.sin(crease)), deep: r * Math.cos(crease), at: (d) => Math.acos(Math.max(0, Math.cos(crease) - d / r)) });
// NOT IN DIMS: the links' ends on the outside. BAND.lipTop is 0.5, but the photographs show more than twice that. On Fratello 9 (two links,
// 223 px/mm along the flank) the end lies 0.9 to 1.05 in at the outer face, 0.4 to 0.5 at the bevel's foot and 0.1 at 0.95
// deep; the roll is 1.1 long on aBlogtoWatch 17. A roll of this radius that starts at a crease of 17 degrees gives 1.13, 0.34, 0.11.
export const LIP = { r: 1.6, crease: 17 * Math.PI / 180 };
/** How deep the valley between two rolled ends is at ds from the middle of a gap 2 g wide. */
export const valley = (lip, g) => { const { along, deep } = lipOf(lip); return (ds) => { const s = Math.max(0, Math.abs(ds) - g); return s >= along ? 0 : deep - lip.r * Math.sqrt(1 - (1 - s / lip.r) ** 2); }; };

/**
 * The side outline of a block from s0 to s1 as runs of points { s, h, n: [s, h], u, g }, clockwise from the outer face.
 * lip: { r, crease } the roll at each end of the outer face; mark: a depth at which it has a point (the bevel's foot).
 * top(s) -> [h, slope]: the outer face where it is not level. u is the distance along the grain.
 */
export function outline(s0, s1, { up, down, lip, ru, mark = 0, top = null, nTop = 12, nLip = 8, nUnder = 6 }) {
  const Q = Math.PI / 2, runs = {}, T = top || (() => [up, 0]), { along, deep, at } = lipOf(lip);
  const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const tilts = mark > 0 && mark < deep ? [...line(5, t => mix(lip.crease, at(mark), t)), ...line(4, t => mix(at(mark), Q, t)).slice(1)] : line(nLip, t => mix(lip.crease, Q, t));
  // m: 1 the end at s1, -1 the end at s0
  const roll = (m) => tilts.map(a => { const e = m > 0 ? s1 : s0, h = up - deep + lip.r * Math.cos(a); return { s: e - m * lip.r * (1 - Math.sin(a)), h, n: [m * Math.sin(a), Math.cos(a)], u: e - m * along + m * lip.r * (a - lip.crease), g: inGap(up - h) }; });
  const foot = (m) => line(nLip, f => { const a = Q * f, e = m > 0 ? s1 : s0; return { s: e - m * ru * (1 - Math.cos(a)), h: ru - down - ru * Math.sin(a), n: [m * Math.cos(a), -Math.sin(a)], u: e + m * (up + ru * a), g: mix(DEEP, 1, smooth(f * 1.15)) }; });
  const end = (m) => [0, 0.2, 0.5, 1].map(t => { const h = mix(up - deep, ru - down, t), s = m > 0 ? s1 : s0; return { s, h, n: [m, 0], u: s + m * (up - h), g: inGap(up - h) }; });
  runs.top = line(nTop, (t) => { const s = mix(s0 + along, s1 - along, t), [h, k] = T(s), l = Math.hypot(1, k); return { s, h, n: [-k / l, 1 / l], u: s, g: 1 }; });
  runs.lip1 = roll(1); runs.end1 = end(1); runs.foot1 = foot(1);
  runs.under = line(nUnder, t => { const s = mix(s1 - ru, s0 + ru, t); return { s, h: -down, n: [0, -1], u: s, g: 1 }; });
  runs.foot0 = foot(-1).reverse(); runs.end0 = end(-1).reverse(); runs.lip0 = roll(-1).reverse();
  return runs;
}

/** Which finish a run has. A foot is satin where it faces the wrist and shaded steel where it turns into the gap. */
const FINISH = { top: 'brush', lip0: 'brush', lip1: 'brush', end0: 'brush', end1: 'brush', under: 'satin' };
const half = (name, run) => name === 'foot1' ? [['brush', run.slice(0, 5)], ['satin', run.slice(4)]] : name === 'foot0' ? [['satin', run.slice(0, 5)], ['brush', run.slice(4)]] : [[FINISH[name], run]];

/**
 * One bar of a link. m: 1 or -1, which side of the bracelet; a: its edge towards the middle, b(s): its outer edge, both
 * counted from the middle; bevel: width of the polished facet on that outer edge, 0 for a centre bar (then both edges face
 * a hairline). hole: { s, h, r } a round hole in the flank. grain: moves the brushing so that no two bars are alike.
 * skin: false leaves out the flat outer face alone, for a plate that draws it itself with something cut into it.
 * open(ds): the depth of the valley in the row beside it, ds from this bar's middle: there its side comes to light.
 * sides: false leaves the two flat sides out, for a piece that has its own.
 */
export function bar(S, B, runs, { m = 1, a, b, up, bevel = 0, hole = null, grain = 0, sides = true, skin = true, open = () => 0 }) {
  const e = EASE, hair = 0.13, X = [m, 0, 0], In = [-m, 0, 0];
  const V = (t, s, h, n, uv, g) => ({ p: B.at(m * t, s, h), n: B.dir(s, n), uv: [uv[0] / BRUSH_TILE, uv[1] / BRUSH_TILE], g });
  const cut = (h) => bevel ? Math.max(0, bevel - (up - h)) : 0;
  const inset = (p) => [p.s - e * p.n[0], p.h - e * p.n[1]];
  const facet = [F45 * m, 0, F45], tilt = (k) => unit([m * (F45 + k), 0, F45 - k]);
  for (const [name, whole] of Object.entries(runs)) for (const [key, run] of half(name, whole)) {
    const wide = name === 'top' ? 6 : 1;
    // the skin across the bar, all but flat: its normals lean by half a degree at the edges
    if (skin || name !== 'top') S.grid(key, run.length, wide + 1, (i, j) => { const p = run[i], f = j / wide, t = mix(a + e, b(p.s) - cut(p.h) - e, f), lean = (f - 0.5) * 0.02 * m; return V(t, p.s, p.h, unit([name === 'top' ? lean : 0, ...p.n]), [p.u, t + grain], p.g); });
    // the edge towards the next row
    S.grid('brush', run.length, 2, (i, j) => { const p = run[i], [s, h] = inset(p); return j ? V(a, s, h, In, [p.u, a + grain], hair) : V(a + e, p.s, p.h, [0, ...p.n], [p.u, a + e + grain], p.g); });
    // the outer edge, down to the flank or on to the facet
    S.grid(bevel && (name === 'top' || name.startsWith('lip')) ? 'polish' : 'brush', run.length, 2, (i, j) => {
      const p = run[i], c = cut(p.h), [s, h] = inset(p);
      if (!j) return V(b(p.s) - c - e, p.s, p.h, [0, ...p.n], [p.u, b(p.s) + grain], p.g);
      const uv = [p.u, b(p.s) + e + grain];
      return c > 0 ? V(b(s) - cut(h), s, h, facet, uv, p.g) : V(b(s), s, h, X, uv, bevel ? Math.max(p.g, 0.45) : hair);
    });
  }
  if (!sides) return;
  // the side towards the next row: in the dark of the hairline, lit where the next row's links round off
  const upper = [...runs.lip0, ...runs.top.slice(1), ...runs.lip1.slice(1)].map(inset), lower = [...runs.end1, ...runs.foot1, ...runs.under.slice(1), ...runs.foot0.slice(1), ...runs.end0].map(inset);
  const s0 = runs.end0[0].s, s1 = runs.end1[0].s, floor = (s) => { let h = 9; for (let i = 0; i + 1 < lower.length; i++) { const [a, p] = lower[i], [c, q] = lower[i + 1]; if ((a - s) * (c - s) <= 0 && a !== c) h = Math.min(h, mix(p, q, (s - a) / (c - a))); } return h > 8 ? -0.1 : h; };
  const wall = (x, n) => S.grid('brush', upper.length, 5, (i, j) => { const [s, h] = upper[i], d = open(s - (s0 + s1) / 2), H = Math.min(h, [h, up - d / 2, up - d, up - d - 0.08, 9][j]); return V(x, s, j === 4 ? floor(s) : H, n, [s, (j === 4 ? floor(s) : H) + grain], [hair + 0.55 * smooth(d / 0.3), 0.5, 0.26, hair, DEEP][j] * (d > 0 ? 1 : j < 4 ? hair / [hair, 0.5, 0.26, hair][j] : 1)); });
  wall(a, In);
  if (!bevel) { wall(b(0), X); return; }
  // the facet: from the edge of the skin straight down to the flank, flat, with the least crown so that it is never one tone
  const low = bevel - 0.7 * e, high = (p) => up - p.h < bevel + 1e-6, crest = [...runs.lip0.filter(high), ...runs.top.slice(1), ...runs.lip1.slice(1).filter(high)];
  S.grid('polish', crest.length, 4, (i, j) => { const [s, h] = inset(crest[i]), f = j / 3, d = mix(Math.min(up - h, low), low, f); return V(b(s) - bevel + d, s, up - d, tilt((f - 0.5) * 0.09), [s, d], mix(Math.max(crest[i].g, 0.6), 1, f)); });
  S.grid('polish', crest.length, 2, (i, j) => { const [s] = inset(crest[i]), d = j ? bevel + e : low; return V(b(s) - (j ? 0 : bevel - low), s, up - d, j ? X : tilt(0.045), [s, d], 1); });
  // the flank, brushed along the bracelet. Its coordinates lie flat in the face: the steel finds its grain triangle by
  // triangle, and coordinates that bend with the band would give each large triangle a tone of its own
  const mid = (runs.top[0].s + runs.top.at(-1).s) / 2, O = B.at(0, mid, 0), along = B.dir(mid, [0, 1, 0]), over = B.dir(mid, [0, 0, 1]);
  const flat = (s, h) => { const p = B.at(0, s, h), y = p[1] - O[1], z = p[2] - O[2]; return [y * along[1] + z * along[2] + mid, y * over[1] + z * over[2] + grain + 4]; };
  const rest = [...runs.lip1, ...runs.end1.slice(1), ...runs.foot1.slice(1), ...runs.under.slice(1), ...runs.foot0.slice(1), ...runs.end0.slice(1), ...runs.lip0.slice(1)].map(inset).filter(([, h]) => up - h > bevel + e + 1e-6);
  const topLine = crest.map(p => [inset(p)[0], up - bevel - e]);
  const round = (r, n = 36) => Array.from({ length: n }, (_, i) => { const w = 2 * Math.PI * i / n; return [hole.s + r * Math.cos(w), hole.h + r * Math.sin(w)]; });
  S.face('brush', [...topLine, ...rest], hole ? [round(hole.r + 0.06)] : [], ([s, h]) => V(b(s), s, h, X, flat(s, h), 1));
  if (hole) screwIn(S, (u, v, w) => B.at(m * (b(hole.s) + w), hole.s + u, hole.h + v), (n) => B.dir(hole.s, [m * n[2], n[0], n[1]]), hole);
}

/** A round hole of radius r in a flat face with a slotted screw sunk in it. at(u, v, w) and dir([u, v, w]): the face's own frame, w out of it. */
export function screwIn(S, at, dir, { r, sunk = 0.14, turn = 0.5, rim = 0.06, slot = 0.13 }) {
  const n = 36, c = (i) => { const w = 2 * Math.PI * i / n; return [Math.cos(w), Math.sin(w)]; };
  const ringOf = (key, r0, w0, n0, g0, r1, w1, n1, g1) => S.grid(key, n + 1, 2, (i, j) => { const [x, y] = c(i % n), q = j ? r1 : r0, k = j ? n1 : n0; return { p: at(x * q, y * q, j ? w1 : w0), n: dir([x * k[0], y * k[0], k[1]]), uv: [(j ? w1 : w0) / BRUSH_TILE, i / n], g: j ? g1 : g0 }; });
  ringOf('polish', r + rim, 0, [-0.2, 0.98], 1, r, -rim, [-0.8, 0.6], 0.8);
  ringOf('polish', r, -rim, [-1, 0], 0.6, r, -sunk - 0.3, [-1, 0], 0.1);
  slotted(S, (u, v, w) => at(u, v, w - sunk), dir, { r: r - 0.045, slot, turn });
  S.face('gap', Array.from({ length: n }, (_, i) => c(i).map(k => k * (r + 0.02))), [], ([u, v]) => ({ p: at(u, v, -sunk - 0.26), n: dir([0, 0, 1]) }));
}

/** A slotted screw head of radius r whose face lies at w = 0: two half discs, with the slot's walls and
 *  floor between them. The face is brushed steel, bright from every side; the slot is dark. */
export function slotted(S, at, dir, { r, slot = 0.13, turn = 0.5, deep = 0.22, e = 0.05, low = 0.3, crown = 0.05 }) {
  const n = 18, C = Math.cos(turn), Z = Math.sin(turn), P = (u, v, w) => at(u * C - v * Z, u * Z + v * C, w), Dn = (u, v, w) => dir([u * C - v * Z, u * Z + v * C, w]);
  const V = (u, v, w, k, g) => ({ p: P(u, v, w), n: Dn(...unit(k)), uv: [u / BRUSH_TILE, v / BRUSH_TILE], g });
  for (const m of [1, -1]) {
    const edge = (q, y) => { const a = Math.asin(y / q); return Array.from({ length: n + 1 }, (_, i) => { const w = a + (Math.PI - 2 * a) * i / n; return [q * Math.cos(w), m * q * Math.sin(w)]; }); };
    const face = edge(r - e, slot + e), out = edge(r, slot), side = (i) => [out[i][0] / r, out[i][1] / r];
    S.face('brush', face, [], ([u, v]) => V(u, v, 0, [u * crown / r, v * crown / r, 1], 1));
    S.grid('brush', n + 1, 3, (i, j) => { const [x, y] = side(i), q = j ? out[i] : face[i]; return V(q[0], q[1], j === 2 ? -low : j ? -e : 0, j === 2 ? [x, y, 0] : j ? [x, y, 0.4] : [x * crown, y * crown, 1], j === 2 ? 0.15 : j ? 0.7 : 1); });
    S.grid('brush', 2, 3, (i, j) => { const f = i ? n : 0, q = j ? out[f] : face[f]; return V(q[0], q[1], j === 2 ? -deep : j ? -e : 0, j === 2 ? [0, -m, 0] : j ? [0, -m, 0.4] : [0, 0, 1], j === 2 ? 0.05 : j ? 0.6 : 1); });
  }
  const x = Math.sqrt(r * r - slot * slot);
  S.grid('brush', 2, 2, (i, j) => V(i ? x : -x, j ? slot : -slot, -deep, [0, 0, 1], 0.05));
}

/** Something dark inside the steel: a block in the flat frame, x0..x1, s0..s1, h0..h1. */
export function block(S, B, x0, x1, s0, s1, h0, h1) {
  const X = [x0, x1], T = [s0, s1], H = [h0, h1];
  for (const k of [0, 1]) {
    const f = k ? 1 : -1, V = (x, s, h, n) => ({ p: B.at(x, s, h), n: B.dir(s, n) });
    S.grid('gap', 2, 2, (i, j) => V(X[k], T[i], H[j], [f, 0, 0]));
    S.grid('gap', 2, 2, (i, j) => V(X[i], T[k], H[j], [0, f, 0]));
    S.grid('gap', 2, 2, (i, j) => V(X[i], T[j], H[k], [0, 0, f]));
  }
}
