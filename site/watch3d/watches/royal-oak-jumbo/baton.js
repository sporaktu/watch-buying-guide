// The long round-ended bar that the hour markers, both hands and the inlay of the AP share: a polished rim round a
// channel of lume.
import * as THREE from '../../vendor/three.module.js';
import { merge } from '../../kit/geo.js';

/**
 * A round-ended bar along +Y with its end arcs centred at (0, y0) and (0, y1), `h` half its width. `runs` is the
 * cross-section from the outside in: polylines of [inset from the edge, z]. Each run is smooth, a new run makes a crease.
 */
export function bar(y0, y1, h, runs, segs = 14) {
  const ring = [];   // [centre y, outward x, outward y] anticlockwise from the lower right
  for (let i = 0; i <= segs; i++) { const a = Math.PI * i / segs; ring.push([y1, Math.cos(a), Math.sin(a)]); }
  for (let i = 0; i <= segs; i++) { const a = Math.PI + Math.PI * i / segs; ring.push([y0, Math.cos(a), Math.sin(a)]); }
  const n = ring.length, parts = runs.map(run => {
    const P = [], N = [], U = [], I = [];
    run.forEach(([d, z], i) => {
      const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)];
      const dd = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dd, dz) || 1;   // the outward normal is (dz, dd) / l
      for (const [cy, x, y] of ring) {
        P.push(x * (h - d), cy + y * (h - d), z);
        N.push(x * dz / l, y * dz / l, dd / l);
        U.push((cy + y * (h - d)) / 9, x * (h - d) / 9);
      }
    });
    for (let i = 0; i + 1 < run.length; i++) for (let j = 0; j < n; j++) {
      const k = (j + 1) % n, a = i * n + j, b = i * n + k, c = (i + 1) * n + k, d = (i + 1) * n + j;
      I.push(a, b, c, a, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    return g;
  });
  return merge(parts);
}

/** The flat face of such a bar, `h` half its width, looking up. */
export function barFace(y0, y1, h, z, segs = 14) {
  const P = [], N = [], U = [], I = [], n = 2 * segs + 2;
  for (let k = 0; k < n; k++) {
    const top = k <= segs, a = top ? Math.PI * k / segs : Math.PI + Math.PI * (k - segs - 1) / segs;
    const x = h * Math.cos(a), y = (top ? y1 : y0) + h * Math.sin(a);
    P.push(x, y, z); N.push(0, 0, 1); U.push(y / 9, x / 9);
    if (k > 1) I.push(0, k - 1, k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

/**
 * A marker or a hand's blade: { metal, lume } geometries. z0 its foot, z1 the crown of its rim, `lume` half the width of
 * the channel. The rim is a softly rounded bevel, as the close pictures show: a bright line at its outer edge, a darker
 * slope, a bright lip at the lume.
 */
export function baton(y0, y1, h, z0, z1, lume) {
  const w = h - lume, side = Math.min(0.16, (z1 - z0) * 0.6);
  const metal = bar(y0, y1, h, [
    [[0, z0], [0, z1 - side]],
    [[0, z1 - side], [0.035, z1 - side + 0.045]],
    [[0.035, z1 - side + 0.045], [w * 0.45, z1 - 0.035], [w * 0.72, z1 - 0.006], [w * 0.88, z1]],
    [[w * 0.88, z1], [w, z1 - 0.03]], [[w, z1 - 0.03], [w, z1 - 0.07]],
  ]);
  return { metal, lume: barFace(y0, y1, lume, z1 - 0.07) };
}
