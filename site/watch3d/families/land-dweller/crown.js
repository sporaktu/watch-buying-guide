import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

// PLACEHOLDER until the real part is built.
export default (size) => {
  const { D } = size;
  async function buildCrown({ M, F }) {
    const group = new THREE.Group(); group.name = 'crown';
    { const o = new THREE.Mesh(lathe([[[0, 0], [D.crownR, 0], [D.crownR, D.crownX1 - D.crownX0], [0, D.crownX1 - D.crownX0]]]), F.polish); o.name = 'crown body'; group.add(o); }
    group.rotation.y = Math.PI / 2; group.position.set(D.crownX0, 0, D.crownZ);
    return { group };
  }
  return { buildCrown };
};
