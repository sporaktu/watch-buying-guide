// Small geometry helpers of this watch: flat outlines cut fine and laid on a curved surface, and mesh shorthand.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, TAU } from '../../kit/geo.js';

export function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/** Triangles of an outline (with holes) cut until no side is longer than `max`; neighbours are cut alike, so no seams open.
 *  put(x, y) -> [x, y, z, nx, ny, nz]; grain 'round' runs the brushing about the watch's axis, 'x' or 'y' along that axis. */
export function laid(outline, holes, put, { max = 1, grain = 'round', down = false, grainR = 20 } = {}) {
  const v2 = (p) => new THREE.Vector2(p[0], p[1]);
  const shape = outline.map(v2), hs = holes.map(h => h.map(v2));
  if (THREE.ShapeUtils.isClockWise(shape)) shape.reverse();
  for (const h of hs) if (!THREE.ShapeUtils.isClockWise(h)) h.reverse();
  const all = [...shape, ...hs.flat()], P = [], N = [], U = [];
  const reps = Math.round(TAU * grainR / BRUSH_TILE) / TAU;
  const emit = (a, b, c) => {
    const o = down ? [a, c, b] : [a, b, c], a0 = Math.atan2(a.y, a.x);
    for (const q of o) {
      const v = put(q.x, q.y); P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]);
      if (grain === 'round') { let d = Math.atan2(q.y, q.x) - a0; d = Math.atan2(Math.sin(d), Math.cos(d)); U.push((a0 + d) * reps, Math.hypot(q.x, q.y) / BRUSH_TILE); }
      else if (grain === 'x') U.push(q.x / BRUSH_TILE, q.y / BRUSH_TILE); else U.push(q.y / BRUSH_TILE, q.x / BRUSH_TILE);
    }
  };
  const mid = (a, b) => a.clone().lerp(b, 0.5);
  const split = (a, b, c) => {
    const l = [a.distanceTo(b) > max, b.distanceTo(c) > max, c.distanceTo(a) > max], n = l.filter(Boolean).length;
    if (!n) return emit(a, b, c);
    if (n === 3) { const p = mid(a, b), q = mid(b, c), r = mid(c, a); split(a, p, r); split(p, b, q); split(r, q, c); return split(p, q, r); }
    if (n === 1) { while (!l[0]) { [a, b, c] = [b, c, a]; l.push(l.shift()); } const p = mid(a, b); split(a, p, c); return split(p, b, c); }
    while (l[2]) { [a, b, c] = [b, c, a]; l.push(l.shift()); }          // the side c-a is the short one
    const p = mid(a, b), q = mid(b, c); split(a, p, c); split(p, q, c); return split(p, b, q);
  };
  for (const f of THREE.ShapeUtils.triangulateShape(shape, hs)) {
    const [a, b, c] = f.map(i => all[i]);
    if ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0) split(a, b, c); else split(a, c, b);
  }
  return buffer(P, N, U);
}

export function buffer(P, N, U, C) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); else g.computeVertexNormals();
  if (C) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}

/** Turn every triangle that faces against its own normals. */
export function agree(g) {
  const p = g.attributes.position, n = g.attributes.normal, ix = g.index.array, e = [0, 0, 0], f = [0, 0, 0];
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]], P = p.array, N = n.array;
    for (let k = 0; k < 3; k++) { e[k] = P[b * 3 + k] - P[a * 3 + k]; f[k] = P[c * 3 + k] - P[a * 3 + k]; }
    const x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    let d = 0; for (let k = 0; k < 3; k++) d += x[k] * (N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]);
    if (d < 0) { ix[i + 1] = c; ix[i + 2] = b; }
  }
  return g;
}

export const circle = (r, n = 160, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(TAU * i / n), cy + r * Math.sin(TAU * i / n)]);
/** Drop the index of geometries so that indexed and plain ones can be merged, and keep only the attributes named. */
export function alike(list, keep = ['position', 'normal', 'uv']) {
  return list.map((g) => {
    const o = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(o.attributes)) if (!keep.includes(k)) o.deleteAttribute(k);
    return o;
  });
}
export function canvasTexture(c, M, { srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = M.maxAniso;
  return t;
}
