// Flat-faced solids for this watch: a small mesher that collects polygons and strips by material, and real cut lettering.
// The Alpine Eagle is a watch of planes meeting at sharp edges, so its links and clasp are built face by face.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';

const TAU = Math.PI * 2;
const V2 = (p) => p.map(([x, y]) => new THREE.Vector2(x, y));
export const circle = (r, n, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i * TAU / n), cy + r * Math.sin(i * TAU / n)]);

/** A flat face at height h with holes, grain along +Y. Contours are [x, y]. */
export function flat(outer, holes, h, tile = BRUSH_TILE) {
  const s = new THREE.Shape(V2(outer)); s.holes = holes.map(k => new THREE.Path(V2(k)));
  const g = new THREE.ShapeGeometry(s), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { uv.setXY(i, p.getY(i) / tile, p.getX(i) / tile); p.setZ(i, h); }
  return g.index ? g.toNonIndexed() : g;
}
/** Upright walls on closed outlines between two heights; inward: seen from inside the outline (a cut), else from outside. */
export function walls(rings, h0, h1, inward) {
  const pos = [], uv = [];
  for (const r of rings) {
    const ccw = r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0;
    const pts = ccw === inward ? r.slice().reverse() : r;
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; for (const [a, z] of [[p, h0], [q, h0], [q, h1], [p, h0], [q, h1], [p, h1]]) { pos.push(a[0], a[1], z); uv.push(z / BRUSH_TILE, i / 9); } });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/**
 * Collects faces by material name. set(matrix, jitter) places what follows: matrix moves it, jitter shifts the brushing so
 * no two pieces carry the same scratches. Points are [x, y, z] with an optional 4th number, the light left there (1 open,
 * 0 shut in: vertex colour, for F.brushedAO and F.polishedAO). out: a direction the face looks towards, roughly.
 */
export function mesher() {
  const B = {}; let M = new THREE.Matrix4(), J = [0, 0];
  const put = (name, pts, nor, uvs) => {
    const b = B[name] || (B[name] = { p: [], n: [], u: [], c: [] }), v = new THREE.Vector3();
    pts.forEach((q, i) => {
      v.set(q[0], q[1], q[2]).applyMatrix4(M); b.p.push(v.x, v.y, v.z);
      v.set(...nor[i]).transformDirection(M); b.n.push(v.x, v.y, v.z);
      b.u.push(uvs[i][0] / BRUSH_TILE + J[0], uvs[i][1] / BRUSH_TILE + J[1]);
      const s = q[3] == null ? 1 : q[3]; b.c.push(s, s, s);
    });
  };
  return {
    set(matrix, jitter = [0, 0]) { M = matrix; J = jitter; },
    /** One flat four-cornered face, polished very slightly hollow or round: corners in turn, each with its own normal. */
    face(name, pts, normals) {
      const flipped = dot(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])), normals[0]) < 0, k = flipped ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
      put(name, k.map(i => pts[i]), k.map(i => unit(normals[i])), k.map(i => [pts[i][1], pts[i][0]]));
    },
    /** One flat polygon, holes allowed, any outline. grain: the axis (0 x, 1 y, 2 z) the brushing runs along. */
    poly(name, pts, out, grain = 1, holes = []) {
      const ax = Math.abs(out[0]) > Math.abs(out[1]) ? (Math.abs(out[0]) > Math.abs(out[2]) ? 0 : 2) : (Math.abs(out[1]) > Math.abs(out[2]) ? 1 : 2);
      const [i, j] = [[1, 2], [2, 0], [0, 1]][ax], flatOf = (r) => r.map(p => new THREE.Vector2(p[i], p[j])), all = [...pts, ...holes.flat()];
      const other = grain === i ? j : i;
      for (const f of THREE.ShapeUtils.triangulateShape(flatOf(pts), holes.map(flatOf))) {
        let [a, b, c] = f.map(k => all[k]), n = unit(cross(sub(b, a), sub(c, a)));
        if (dot(n, out) < 0) { [b, c] = [c, b]; n = n.map(x => -x); }
        put(name, [a, b, c], [n, n, n], [a, b, c].map(p => [p[grain], p[other]]));
      }
    },
    /** A band between two lines of points, rounded over where neighbouring faces meet at less than `crease` degrees. */
    strip(name, left, right, out, { crease = 38, along = true } = {}) {
      const n = left.length - 1, N = [], len = [0], lim = Math.cos(crease * Math.PI / 180);
      for (let i = 0; i < n; i++) {
        const c = unit(cross(sub(left[i + 1], right[i]), sub(right[i + 1], left[i]))), m = [0, 1, 2].map(k => (left[i][k] + left[i + 1][k]) / 2);
        const o = typeof out === 'function' ? out(m, i) : out;
        N.push(dot(c, o) < 0 ? c.map(x => -x) : c); len.push(len[i] + Math.hypot(...sub(left[i + 1], left[i])));
      }
      const at = (q, k) => { const o = N[k]; return o && dot(o, N[q]) > lim ? unit([0, 1, 2].map(x => o[x] + N[q][x])) : N[q]; };
      for (let q = 0; q < n; q++) {
        const n0 = at(q, q - 1), n1 = at(q, q + 1), [a, b, c, d] = [left[q], right[q], right[q + 1], left[q + 1]];
        const uv = (p, l) => (along ? [l, p[0]] : [p[0], l]), g = unit(cross(sub(b, a), sub(c, a))), f = dot(g, N[q]) >= 0 && Math.hypot(...cross(sub(b, a), sub(c, a))) > 1e-9 || dot(unit(cross(sub(c, a), sub(d, a))), N[q]) > 0.5;
        const T = f ? [[a, b, c], [a, c, d]] : [[a, c, b], [a, d, c]], nn = new Map([[a, n0], [b, n0], [c, n1], [d, n1]]), ll = new Map([[a, len[q]], [b, len[q]], [c, len[q + 1]], [d, len[q + 1]]]);
        for (const t of T) put(name, t, t.map(p => nn.get(p)), t.map(p => uv(p, ll.get(p))));
      }
    },
    /** One geometry a material: { name: BufferGeometry }. */
    geometries() {
      return Object.fromEntries(Object.entries(B).map(([k, b]) => {
        const g = new THREE.BufferGeometry();
        for (const [a, d, s] of [['position', b.p, 3], ['normal', b.n, 3], ['uv', b.u, 2], ['color', b.c, 3]]) g.setAttribute(a, new THREE.Float32BufferAttribute(d, s));
        return [k, g];
      }));
    },
  };
}
