// Letters cut into a flat steel face as real geometry: the face gets a hole for each letter, sloping walls go down from its rim to a narrower
// floor, and the islands inside a, d, g, 0 are left standing at the face's height. The slopes are what makes an engraving read: one catches
// the light, the one across the stroke is in shade. No texture, so it stays sharp at any distance, on a phone too.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';

const ccw = (l) => { let s = 0; l.forEach((p, i) => { const q = l[(i + 1) % l.length]; s += p[0] * q[1] - q[0] * p[1]; }); return s < 0 ? l.slice().reverse() : l; };
/** Moves a loop's outline out by d (in for a negative d): along the mean of its two edges' normals, never further than twice d at a sharp corner. */
function grow(loop, d) {
  const n = loop.length;
  return loop.map((p, i) => {
    const a = loop[(i + n - 1) % n], b = loop[(i + 1) % n], la = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, lb = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
    const nx = (p[1] - a[1]) / la + (b[1] - p[1]) / lb, ny = -(p[0] - a[0]) / la - (b[0] - p[0]) / lb, k = Math.max(0.5, (nx * nx + ny * ny) / 2);
    return [p[0] + nx * d / k, p[1] + ny * d / k];
  });
}
function geometry(P, N) {
  const g = new THREE.BufferGeometry(), U = []; for (let i = 0; i < P.length; i += 3) U.push(P[i] / BRUSH_TILE, P[i + 1] / BRUSH_TILE);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}
/** A flat face at height z, seen from +Z, with holes. */
export function face(outline, holes, z) {
  const v = [outline, ...holes].map((l) => l.map((p) => new THREE.Vector2(p[0], p[1]))), all = v.flat(), P = [], N = [];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v[0], v.slice(1))) {
    const A = all[a], B = all[b], C = all[c], up = (B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y) > 0;
    for (const q of up ? [A, B, C] : [A, C, B]) { P.push(q.x, q.y, z); N.push(0, 0, 1); }
  }
  return geometry(P, N);
}
/** A sloping wall between two loops of the same count, looking up and in towards the cut; smooth round a curve, sharp at a corner. */
function slope(top, foot, z1, z0) {
  const P = [], N = [], n = top.length, flat = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ux = top[j][0] - top[i][0], uy = top[j][1] - top[i][1], wx = foot[i][0] - top[i][0], wy = foot[i][1] - top[i][1], wz = z0 - z1;
    let q = [uy * wz, -ux * wz, ux * wy - uy * wx]; const l = Math.hypot(...q) || 1, s = q[2] < 0 ? -1 : 1; flat.push(q.map((v) => v * s / l));
  }
  // at each corner of the outline: the mean of the two walls' normals where they turn by less than about 40 degrees
  const at = (i, k) => { const a = flat[i], b = flat[(i + (k ? 1 : n - 1)) % n], d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; if (d < 0.8) return a; const m = [a[0] + b[0], a[1] + b[1], a[2] + b[2]], l = Math.hypot(...m); return m.map((v) => v / l); };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = [...top[i], z1], b = [...top[j], z1], c = [...foot[j], z0], d = [...foot[i], z0], n0 = at(i, 0), n1 = at(i, 1), f = flat[i];
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], look = (e[1] * g[2] - e[2] * g[1]) * f[0] + (e[2] * g[0] - e[0] * g[2]) * f[1] + (e[0] * g[1] - e[1] * g[0]) * f[2];
    const six = [[a, n0], [b, n1], [c, n1], [a, n0], [c, n1], [d, n0]];
    for (const k of look > 0 ? [0, 1, 2, 3, 4, 5] : [0, 2, 1, 3, 5, 4]) { P.push(...six[k][0]); N.push(...six[k][1]); }
  }
  return geometry(P, N);
}
/**
 * Cuts letters ({ body, counters } from lettering.js outlines) `depth` deep into a face at height z.
 * Returns { holes: loops for face(), islands: [geometry] at the face's height, walls: [geometry], floors: [geometry] }.
 * wide: how far the rim stands outside the letter's own outline; narrow: how far the floor's edge lies inside it.
 */
export function engrave({ body, counters }, z, depth, wide = 0.012, narrow = 0.03) {
  const holes = [], islands = [], walls = [], floors = [], inside = (p, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > p[1]) !== (l[j][1] > p[1]) && p[0] < (l[j][0] - l[i][0]) * (p[1] - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
  for (const b of body) {
    const o = ccw(b), rim = grow(o, wide), foot = grow(o, -narrow), mine = counters.filter((c) => inside(c[0], o)).map(ccw), feet = [];
    holes.push(rim); walls.push(slope(rim, foot, z, z - depth));
    for (const c of mine) { const top = grow(c, -wide), low = grow(c, narrow); feet.push(low); walls.push(slope(top, low, z, z - depth)); islands.push(face(top, [], z)); }
    floors.push(face(foot, feet, z - depth));
  }
  return { holes, islands, walls, floors };
}
