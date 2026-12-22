// Breitling's script B, drawn as two pen strokes, and the sweep that turns a stroke into metal. The crown carries it raised,
// the clasp's plate engraved. No canvas here: the bracelet is also built in node, for its loop check.
import * as THREE from '../../vendor/three.module.js';

/**
 * [x, y, width] along the pen's way, mm on the clasp's plate, from its middle [R: by eye off the plate in Fratello's and
 * aBlogtoWatch's pictures, each laid straight on a millimetre grid; the two agree to 0.1 mm].
 */
export const SCRIPT_B = [
  // down the stem, round the foot, and up the thin left loop to the stem again
  [[0.42, 3.08, 0.7], [0.44, 2.55, 0.64], [0.42, 1.9, 0.6], [0.28, 1.0, 0.56], [-0.02, 0.0, 0.5], [-0.52, -1.0, 0.44], [-1.1, -1.75, 0.4],
    [-1.68, -2.14, 0.42], [-2.2, -2.18, 0.56], [-2.56, -1.78, 0.7], [-2.52, -1.1, 0.68], [-2.0, -0.12, 0.5], [-1.2, 0.95, 0.3], [-0.5, 1.6, 0.22], [0.2, 2.0, 0.2]],
  // the upper bowl, the small curl, the lower bowl
  [[0.6, 2.08, 0.2], [1.1, 2.24, 0.32], [1.7, 2.24, 0.5], [2.28, 1.95, 0.64], [2.6, 1.4, 0.66], [2.4, 0.8, 0.56], [1.95, 0.4, 0.38], [1.4, 0.13, 0.22],
    [0.9, 0.17, 0.18], [0.66, 0.4, 0.18], [0.92, 0.66, 0.2], [1.36, 0.64, 0.24], [1.76, 0.36, 0.34], [2.05, -0.2, 0.46], [2.04, -0.85, 0.54],
    [1.72, -1.5, 0.58], [1.15, -1.98, 0.6], [0.5, -2.14, 0.58], [-0.12, -1.86, 0.44]],
];

/**
 * A stroke swept in the plane z = 0. section(h) gives, for half the pen's width there, the points across it from the right
 * of the pen's way to its left: [across, z, normal across, normal up, grey]. scale is [x, y], applied to the letter.
 */
export function penStroke(points, section, { scale = [1, 1], steps = 6 } = {}) {
  const line = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0] * scale[0], p[1] * scale[1], p[2] * scale[0])), false, 'centripetal');
  const n = (points.length - 1) * steps, P = [], N = [], U = [], C = [], index = [], p = new THREE.Vector3(), t = new THREE.Vector3();
  let cols = 0;
  for (let i = 0; i <= n; i++) {
    line.getPoint(i / n, p); line.getTangent(i / n, t);
    const l = Math.hypot(t.x, t.y) || 1, sx = -t.y / l, sy = t.x / l, row = section(p.z / 2);
    cols = row.length;
    for (const [a, z, na, nz, grey] of row) {
      const k = Math.hypot(na, nz);
      P.push(p.x + sx * a, p.y + sy * a, z); N.push(sx * na / k, sy * na / k, nz / k); U.push((p.x + sx * a) / 9, (p.y + sy * a) / 9); C.push(grey, grey, grey);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < cols - 1; j++) { const a = i * cols + j, b = a + cols; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.setIndex(index);
  return g;
}
