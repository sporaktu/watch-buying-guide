// The polished steel body: a drop that runs out into the neck the bracelet starts from. One skin, lofted along the length.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo } from '../../kit/geo.js';
import { D, bodyRows, footZ, underZ, neckTopZ } from './dims.js';

const { PI, cos, sin, min, max } = Math;

function buildCase({ steel }) {
  const group = new THREE.Group(); group.name = 'case';
  const rows = bodyRows(80), N = 72;
  const top = (y) => (y < -13 ? neckTopZ(y) : min(8.4, footZ(y) + 0.25)), soft = (y) => { const t = min(1, max(0, (-11 - y) / 6)); return t * t * (3 - 2 * t); };
  const at = (i, j, out) => {
    const [w, y] = rows[i], a = underZ(y), b = top(y), m = (a + b) / 2, h = (b - a) / 2, f = 2 * PI * j / N, n = 2 / (9 - 5 * soft(y));
    const c = cos(f), s = sin(f), p = (v) => Math.sign(v) * Math.abs(v) ** n;
    out[0] = w * p(c); out[1] = y; out[2] = m + h * p(s);
  };
  const body = new THREE.Mesh(gridGeo(rows.length, N, at, null, { closedJ: true, flip: true }), steel.metal); body.name = 'case body'; group.add(body);
  return { group };
}
export default { buildCase };
