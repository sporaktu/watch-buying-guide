// Flat-faced metal from outlines: the hands (hands.js) and the markers and gauge pointer (dial.js) are all plates with
// polished slopes, and every face must be truly flat to mirror as the real ones do.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, polyArea } from '../../kit/geo.js';

/** The whole of an outline from its right half, bottom to top. */
export const mirrored = (right) => [...right, ...right.filter(([x]) => x > 1e-6).reverse().map(([x, y]) => [-x, y])];
export const ccw = (p) => (polyArea(p) < 0 ? [...p].reverse() : p);

/** Flat triangles from a list of corners; u runs along the hand, as its brushing does. */
export function flat(P, tile = BRUSH_TILE) {
  const g = new THREE.BufferGeometry(), U = [];
  for (let i = 0; i < P.length; i += 3) U.push(P[i + 1] / tile, P[i] / tile);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}
/** The flat between an outline (anticlockwise) and its windows, at height z, looking up or down. */
export function face(outline, windows, z, up = true) {
  const v = (p) => new THREE.Vector2(p[0], p[1]), all = [outline, ...windows].flat(), P = [];
  for (const t of THREE.ShapeUtils.triangulateShape(outline.map(v), windows.map((w) => w.map(v)))) {
    let [a, b, c] = t.map((i) => all[i]);
    if (((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) !== up) [b, c] = [c, b];
    for (const p of [a, b, c]) P.push(p[0], p[1], z);
  }
  return P;
}
/** The strip between two outlines of the same corners, a at za and b at zb; outward for an anticlockwise pair going up. */
export function strip(a, za, b, zb) {
  const P = [];
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length, p = [...a[i], za], q = [...a[j], za], r = [...b[j], zb], s = [...b[i], zb];
    P.push(...p, ...q, ...r, ...p, ...r, ...s);
  }
  return P;
}
