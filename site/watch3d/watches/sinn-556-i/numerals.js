// The four numerals of the 556 A's dial, and the way a raised, flat-topped shape with holes in it is made of an outline.
//
// The outlines are points read on Sinn's front picture of the 556 A RS (23.12 px/mm) [R], in mm about each figure's own
// middle, +y up: a solid runs anticlockwise and a hole clockwise, a third number of 1 marks a sharp corner, and the rest are
// joined smoothly. The 9 is the 6 turned half round: the two outlines differ by less than a pixel of the picture.
import * as THREE from '../../vendor/three.module.js';
import { smoothLoop } from './logo.js';

const FIGURES = {
  2: [
    [[-1.725, 0.735, 1], [-1.079, 0.537, 1], [-0.88, 0.837], [-0.634, 1.054], [-0.302, 1.183], [0.058, 1.198], [0.384, 1.154],
    [0.712, 1.013], [0.923, 0.74], [0.898, 0.434], [0.631, 0.214], [0.301, 0.067], [-0.038, -0.057], [-0.352, -0.162],
    [-0.693, -0.281], [-1.022, -0.428], [-1.283, -0.628], [-1.51, -0.907], [-1.642, -1.239], [-1.671, -1.568],
    [-1.633, -1.927, 1], [1.712, -1.925, 1], [1.723, -1.193, 1], [-0.834, -1.179, 1], [-0.518, -1.003], [-0.189, -0.859],
    [0.182, -0.738], [0.527, -0.634], [0.865, -0.508], [1.185, -0.345], [1.458, -0.114], [1.642, 0.192], [1.725, 0.569],
    [1.691, 0.919], [1.539, 1.242], [1.306, 1.514], [1.004, 1.708], [0.637, 1.84], [0.283, 1.908], [-0.077, 1.927],
    [-0.436, 1.893], [-0.782, 1.794], [-1.1, 1.627], [-1.394, 1.371], [-1.585, 1.068]],
  ],
  3: [
    [[-1.72, 1.133, 1], [-1.236, 0.761, 1], [-0.932, 0.962], [-0.633, 1.11], [-0.288, 1.221], [0.044, 1.251], [0.406, 1.222],
    [0.713, 1.11], [0.907, 0.832], [0.795, 0.566], [0.461, 0.447], [0.13, 0.405], [-0.233, 0.368, 1], [-0.215, -0.261, 1],
    [0.148, -0.265], [0.508, -0.291], [0.819, -0.388], [0.996, -0.665], [0.913, -0.993], [0.641, -1.154], [0.286, -1.219],
    [-0.076, -1.231], [-0.434, -1.191], [-0.771, -1.068], [-1.044, -0.882], [-1.323, -0.651, 1], [-1.883, -1.015, 1],
    [-1.644, -1.288], [-1.369, -1.524], [-1.088, -1.7], [-0.755, -1.839], [-0.402, -1.914], [-0.07, -1.94], [0.292, -1.939],
    [0.652, -1.903], [0.999, -1.801], [1.327, -1.649], [1.59, -1.452], [1.798, -1.16], [1.883, -0.813], [1.872, -0.484],
    [1.732, -0.156], [1.492, 0.114, 1], [1.705, 0.405], [1.804, 0.746], [1.762, 1.101], [1.571, 1.436], [1.29, 1.66],
    [0.963, 1.813], [0.614, 1.908], [0.253, 1.94], [-0.108, 1.939], [-0.465, 1.88], [-0.837, 1.758], [-1.158, 1.59],
    [-1.454, 1.38]],
  ],
  6: [
    [[-1.122, 0.297, 1], [-1.026, 0.643], [-0.778, 0.939], [-0.469, 1.123], [-0.088, 1.212], [0.273, 1.198], [0.629, 1.127],
    [0.994, 0.983], [1.307, 0.799, 1], [1.889, 1.176, 1], [1.613, 1.408], [1.315, 1.607], [0.991, 1.762], [0.649, 1.871],
    [0.294, 1.921], [-0.065, 1.922], [-0.422, 1.877], [-0.767, 1.783], [-1.091, 1.629], [-1.383, 1.424], [-1.602, 1.143],
    [-1.744, 0.815], [-1.836, 0.468], [-1.879, 0.111], [-1.889, -0.248], [-1.845, -0.604], [-1.731, -0.944], [-1.555, -1.255],
    [-1.301, -1.507], [-1.001, -1.703], [-0.664, -1.824], [-0.313, -1.9], [0.046, -1.922], [0.405, -1.899], [0.756, -1.823],
    [1.091, -1.698], [1.395, -1.508], [1.651, -1.257], [1.823, -0.947], [1.87, -0.595], [1.788, -0.25], [1.584, 0.042],
    [1.302, 0.261], [0.975, 0.408], [0.631, 0.513], [0.277, 0.571], [-0.083, 0.572], [-0.438, 0.516], [-0.785, 0.422]],
    [[-0.149, -0.149], [0.209, -0.138], [0.558, -0.21], [0.864, -0.383], [0.989, -0.687], [0.795, -0.996], [0.475, -1.144],
    [0.121, -1.191], [-0.236, -1.167], [-0.597, -1.033], [-0.838, -0.788], [-0.795, -0.47], [-0.52, -0.258]],
  ],
};

const turned = (loops) => loops.map(l => l.map(p => [-p[0], -p[1], p[2]]));
const bar = (w, h) => [[-w / 2, -h / 2, 1], [w / 2, -h / 2, 1], [w / 2, h / 2, 1], [-w / 2, h / 2, 1]];

/** The figures of one numeral as loops on the dial. at: where the middle of the 2, 3, 6 or 9 stands; one: the 1 of the 12. */
export function numeral({ figure, at, one }) {
  const loops = figure === 9 ? turned(FIGURES[6]) : FIGURES[figure], put = (l, c) => l.map(p => [p[0] + c[0], p[1] + c[1], p[2]]);
  return [loops.map(l => put(l, at)), ...(one ? [[put(bar(one.w, one.h), one.at)]] : [])];
}

/**
 * A raised shape: one solid loop and its holes, straight up from z0 and over a small slope `e` wide to a flat top at z1.
 * Sides are shaded round where the outline is smooth and flat where it turns a corner.
 */
export function raised(loops, z0, z1, e) {
  const P = [], N = [], U = [], tops = [];
  const put = (p, z, n) => { P.push(p[0], p[1], z); N.push(...n); U.push(p[0], p[1]); };
  for (const points of loops) {
    const l = smoothLoop(points.map(p => [p[0], p[1], p[2] || 0]), 6).filter((p, i, a) => Math.hypot(p[0] - a[(i + 1) % a.length][0], p[1] - a[(i + 1) % a.length][1]) > 1e-5), n = l.length;
    // the way out of the solid on each side of the loop, and at each point: along both sides at a corner, their mean elsewhere
    const side = l.map((p, i) => { const q = l[(i + 1) % n], d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / d, (p[0] - q[0]) / d]; });
    const mean = l.map((p, i) => { const a = side[(i + n - 1) % n], b = side[i], s = 1 + a[0] * b[0] + a[1] * b[1]; return { v: [(a[0] + b[0]) / s, (a[1] + b[1]) / s], soft: s > 1.86 }; });
    const top = l.map((p, i) => [p[0] - mean[i].v[0] * e, p[1] - mean[i].v[1] * e]);
    const way = (i, k, z) => { const v = mean[k].soft ? mean[k].v : side[i], h = Math.hypot(v[0], v[1], z); return [v[0] / h, v[1] / h, z / h]; };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = l[i], b = l[j], c = top[i], d = top[j], zs = z1 - e;
      for (const [q, r, s, t, za, zb, lean] of [[a, b, b, a, z0, zs, 0], [a, b, d, c, zs, z1, 1]]) {
        const na = way(i, i, lean), nb = way(i, j, lean);
        put(q, za, na); put(r, za, nb); put(s, zb, nb); put(q, za, na); put(s, zb, nb); put(t, zb, na);
      }
    }
    tops.push(top.map(p => new THREE.Vector2(p[0], p[1])));
  }
  const flat = tops.flat();
  for (const t of THREE.ShapeUtils.triangulateShape(tops[0], tops.slice(1))) {
    const [a, b, c] = t.map(i => flat[i]), left = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y) > 0;
    for (const p of left ? [a, b, c] : [a, c, b]) put([p.x, p.y], z1, [0, 0, 1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}
