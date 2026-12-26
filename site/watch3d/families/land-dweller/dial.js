import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

// PLACEHOLDER until the real part is built.
export default (size) => {
  const { D } = size;
  async function buildDial({ M, F }) {
    const group = new THREE.Group(); group.name = 'dial';
    { const o = new THREE.Mesh(lathe([[[0, D.dialZ - 0.4], [D.ringR1, D.dialZ - 0.4], [D.ringR1, D.dialZ], [0, D.dialZ]]]), F.lacquer); o.name = 'dial plate'; group.add(o); }
    return { group };
  }
  return { buildDial };
};
