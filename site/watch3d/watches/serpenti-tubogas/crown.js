import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
function buildCrown({ model, trim }) {
  const group = new THREE.Group(); group.name = 'crown'; const c = D.crown;
  const m = new THREE.Mesh(lathe([[[c.r, 0], [c.r, c.x1 - c.x0], [0, c.x1 - c.x0]]]), trim(model).metal); m.name = 'crown sleeve'; group.add(m);
  group.rotation.y = Math.PI / 2; group.position.set(c.x0, c.y, c.z); return { group };
}
export default { buildCrown };
