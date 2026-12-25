import * as THREE from '../../vendor/three.module.js';
import { gridGeo } from '../../kit/geo.js';
import { D, dropAt } from './dims.js';
function buildBack({ steel }) {
  const group = new THREE.Group(); group.name = 'back';
  const g = gridGeo(4, 160, (i, j, out) => { const f = j / 160 * Math.PI * 2, r = [[1.0, 2.2], [1.0, 0.25], [1.25, 0], [99, 0]][i], p = r[0] > 90 ? D.C : dropAt(D.RIM, f, r[0]); out[0] = p[0]; out[1] = p[1]; out[2] = r[1]; }, null, { closedJ: true });
  const m = new THREE.Mesh(g, steel.metal); m.name = 'back plate'; group.add(m); return { group };
}
export default { buildBack };
