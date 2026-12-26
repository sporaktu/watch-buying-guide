import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

// PLACEHOLDER until the real part is built.
export default (size) => {
  const { D } = size;
  async function buildMovement({ M, F }) {
    const group = new THREE.Group(); group.name = 'movement';
    { const o = new THREE.Mesh(lathe([[[0, D.moveZ0], [D.moveR, D.moveZ0], [D.moveR, D.moveZ1], [0, D.moveZ1]]]), F.satin); o.name = 'movement plate'; group.add(o); }
    return { group };
  }
  return { buildMovement };
};
