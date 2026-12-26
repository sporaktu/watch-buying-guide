import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

// PLACEHOLDER until the real part is built.
export default (size) => {
  const { D } = size;
  async function buildCrystal({ M, F }) {
    const group = new THREE.Group(); group.name = 'crystal';
    { const o = new THREE.Mesh(lathe([[[D.glassR, D.glassUnder], [D.glassR, D.glassTop], [0, D.glassTop]]]), M.crystal); o.name = 'crystal'; group.add(o); }
    return { group };
  }
  return { buildCrystal };
};
