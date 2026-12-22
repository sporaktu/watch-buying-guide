// Flat facets with a little life in them, for the hour and minute hands and the applied markers. Each facet keeps its own normal,
// leaning a degree or two towards its edges the way a diamond-cut face does, so light crosses it instead of switching on and off.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';

const V = (p) => new THREE.Vector3(...p);
/**
 * A four-cornered face a, b (one end), d, c (the other end; repeat a corner for a triangle), seen from `out`. bow: degrees the
 * normal leans outwards at the ends [along a to d, across a to b].
 */
export function facet(a, b, c, d, out, { bow = [2, 1.5], n = [8, 4], jitter = 0 } = {}) {
  const [A, B, C, E] = [a, b, c, d].map(V), at = (u, v) => new THREE.Vector3().addScaledVector(A, (1 - u) * (1 - v)).addScaledVector(B, (1 - u) * v).addScaledVector(C, u * v).addScaledVector(E, u * (1 - v));
  const N = new THREE.Vector3().crossVectors(V(c).sub(A), V(d).sub(B)).normalize(); if (N.dot(V(out)) < 0) N.negate();
  const along = at(1, 0.5).sub(at(0, 0.5)).normalize(), across = new THREE.Vector3().crossVectors(N, along).normalize(); if (across.dot(at(0.3, 1).sub(at(0.3, 0))) < 0) across.negate();
  const P = [], M = [], U = [], I = [], k = Math.PI / 180, w = n[1] + 1;
  for (let i = 0; i <= n[0]; i++) for (let j = 0; j <= n[1]; j++) {
    const u = i / n[0], v = j / n[1], p = at(u, v), m = N.clone().addScaledVector(along, Math.tan(bow[0] * k) * (2 * u - 1)).addScaledVector(across, Math.tan(bow[1] * k) * (2 * v - 1)).normalize();
    P.push(p.x, p.y, p.z); M.push(m.x, m.y, m.z); U.push(p.dot(along) / BRUSH_TILE + jitter, p.dot(across) / BRUSH_TILE + jitter);
    if (i && j) { const q = (i - 1) * w + j - 1, r = i * w + j - 1; I.push(q, r, r + 1, q, r + 1, q + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return faceOut(g);
}
/** Turn any triangle that winds against its own normals. */
export function faceOut(g) {
  const p = g.attributes.position, n = g.attributes.normal, I = g.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3();
  for (let i = 0; i < I.length; i += 3) {
    a.fromBufferAttribute(p, I[i]); b.fromBufferAttribute(p, I[i + 1]).sub(a); c.fromBufferAttribute(p, I[i + 2]).sub(a); b.cross(c); m.fromBufferAttribute(n, I[i]).add(c.fromBufferAttribute(n, I[i + 1]));
    if (b.dot(m) < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
  }
  return g;
}
