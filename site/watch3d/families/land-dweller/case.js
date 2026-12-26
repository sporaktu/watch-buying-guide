import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

// PLACEHOLDER until the real part is built.
export default (size) => {
  const { D } = size;
  async function buildCase({ M, F }) {
    const group = new THREE.Group(); group.name = 'case';
    { const o = new THREE.Mesh(lathe([[[D.openR, 0], [D.bezelR, 0], [D.bezelR, D.caseTop], [D.openR, D.caseTop], [D.openR, 0]]]), F.satin); o.name = 'case ring'; group.add(o); }
    return { group };
  }
  return { buildCase };
};
