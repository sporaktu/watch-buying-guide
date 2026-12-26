import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

// PLACEHOLDER until the real part is built.
export default (size) => {
  const { D } = size;
  async function buildBack({ M, F }) {
    const group = new THREE.Group(); group.name = 'back';
    { const o = new THREE.Mesh(lathe([[[D.backGlassR, D.backZ], [D.backR1, D.backZ], [D.backR1, 0], [D.backGlassR, 0], [D.backGlassR, D.backZ]]]), F.polish); o.name = 'back ring'; group.add(o); }
    return { group };
  }
  return { buildBack };
};
