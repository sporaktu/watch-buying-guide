// Flat-faced steel with sharp, bright edges: a solid is the space inside a set of planes. This case is cut from such
// solids: guards, lugs, notches, end bar. Each face takes its own finish, and every edge between two faces is a true small
// round of radius `edge`, drawn as three narrow polished strips, so it catches the light as a thin line.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge } from '../../kit/geo.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** A plane facing `n`, through the point p. finish: a name of your choosing ('polished', 'brushed' ...), or null for a face
 *  that is hidden inside other steel: it is not drawn and its edges stay sharp, so two solids meet there without a seam.
 *  grain: the direction of the brushing. dome: how far the normals lean outwards at the face's edge, in radians: a hand
 *  polished flat is never dead flat, and the lean keeps it from mirroring one single point of the room. */
export const plane = (n, p, finish = 'polished', { grain = [0, 1, 0], dome = 0 } = {}) => { const u = unit(n); return { n: u, d: dot(u, p), finish, grain, dome }; };
/** The plane through three points, seen anticlockwise from outside. */
export const through = (a, b, c, finish, opts) => plane(cross(b.map((v, i) => v - a[i]), c.map((v, i) => v - a[i])), a, finish, opts);

/** The polygon of plane k left after every other plane has cut it. */
function face(planes, k, size = 200) {
  const { n, d } = planes[k], a = unit(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), b = cross(n, a), o = n.map(v => v * d);
  let poly = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => o.map((c, i) => c + size * (u * a[i] + v * b[i])));
  for (let j = 0; j < planes.length && poly.length; j++) {
    if (j === k) continue;
    const q = planes[j], out = [];
    for (let i = 0; i < poly.length; i++) {
      const P = poly[i], Q = poly[(i + 1) % poly.length], s = dot(q.n, P) - q.d, t = dot(q.n, Q) - q.d;
      if (s <= 1e-9) out.push(P);
      if ((s < -1e-9 && t > 1e-9) || (s > 1e-9 && t < -1e-9)) out.push(mix(P, Q, s / (s - t)));
    }
    poly = out;
  }
  return poly.filter((p, i) => Math.hypot(...p.map((v, c) => v - poly[(i + 1) % poly.length][c])) > 1e-6);
}

/**
 * The solid inside `planes`: { finish: BufferGeometry }, one geometry a finish, edges under 'edge' unless `edgeFinish` says.
 * An edge is rounded only between two drawn faces. Texture coordinates are mm / BRUSH_TILE with U along the face's grain, so the
 * brushing runs on from one solid to the next where their faces are in one plane.
 */
export function solid(planes, { edge = 0.08, strips = 3, edgeFinish = 'edge' } = {}) {
  const all = planes.slice();
  if (edge > 0) {
    const polys = planes.map((_, k) => face(planes, k));
    const on = (q, p) => Math.abs(dot(q.n, p) - q.d) < 1e-6;
    for (let i = 0; i < planes.length; i++) for (let j = i + 1; j < planes.length; j++) {
      const A = planes[i], B = planes[j], c = dot(A.n, B.n);
      if (!A.finish || !B.finish || c > 0.9995 || polys[i].length < 3 || polys[i].filter(p => on(B, p)).length < 2) continue;
      // the round's middle line lies `edge` inside both faces: m = s (A.n + B.n) with A.n . m = A.d - edge, B.n . m = B.d - edge
      const a = A.d - edge, b = B.d - edge, det = 1 - c * c, s = (a - c * b) / det, t = (b - c * a) / det, m = A.n.map((v, x) => v * s + B.n[x] * t);
      const angle = Math.acos(Math.max(-1, Math.min(1, c)));
      for (let k = 1; k <= strips; k++) {
        const f = k / (strips + 1), n = unit(A.n.map((v, x) => (v * Math.sin((1 - f) * angle) + B.n[x] * Math.sin(f * angle)) / Math.sin(angle)));
        all.push({ n, d: dot(n, m) + edge, finish: A.edge || B.edge || edgeFinish, grain: [0, 1, 0], dome: 0 });
      }
    }
  }
  const lists = {};
  all.forEach((q, k) => {
    if (!q.finish) return;
    const poly = face(all, k);
    if (poly.length < 3) return;
    const L = lists[q.finish] || (lists[q.finish] = { P: [], N: [], U: [] });
    const mid = [0, 1, 2].map(c => poly.reduce((s, p) => s + p[c], 0) / poly.length), far = Math.max(...poly.map(p => Math.hypot(...p.map((v, c) => v - mid[c]))));
    let g = q.grain.map((v, c) => v - q.n[c] * dot(q.grain, q.n));
    if (Math.hypot(...g) < 1e-3) g = cross(q.n, [1, 0, 0]);
    g = unit(g);
    const h = cross(q.n, g);
    const add = (p) => { L.P.push(...p); L.N.push(...unit(q.n.map((v, c) => v + q.dome * (p[c] - mid[c]) / far))); L.U.push(dot(p, g) / BRUSH_TILE, dot(p, h) / BRUSH_TILE); };
    for (let i = 0; i < poly.length; i++) { add(mid); add(poly[i]); add(poly[(i + 1) % poly.length]); }
  });
  const out = {};
  for (const [name, { P, N, U }] of Object.entries(lists)) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    out[name] = geo;
  }
  return out;
}

/** Collects what solid() returns, and any other geometry, by finish; meshes(materials) makes one mesh a finish. */
export function collector() {
  const lists = {};
  const add = (parts, move) => { for (const [name, g] of Object.entries(parts)) { if (move) g.applyMatrix4(move); (lists[name] || (lists[name] = [])).push(g.index ? g.toNonIndexed() : g); } return api; };
  const api = {
    add,
    meshes(materials) {
      const group = new THREE.Group();
      for (const [name, list] of Object.entries(lists)) {
        if (!materials[name]) throw new Error(`no material for the finish "${name}"`);
        const mesh = new THREE.Mesh(merge(list), materials[name]);
        mesh.name = name;
        group.add(mesh);
      }
      return group;
    },
  };
  return api;
}
