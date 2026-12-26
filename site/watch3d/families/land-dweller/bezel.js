import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

// PLACEHOLDER until the real part is built.
export default (size) => {
  const { D } = size;
  async function buildBezel({ M, F }) {
    const group = new THREE.Group(); group.name = 'bezel';
    { const o = new THREE.Mesh(lathe([[[D.glassR + 0.1, D.bezelZ0], [D.bezelEdgeR, D.bezelZ0], [D.bezelEdgeR, D.bezelTop], [D.glassR + 0.1, D.bezelTop], [D.glassR + 0.1, D.bezelZ0]]]), F.polish); o.name = 'bezel ring'; group.add(o); }
    return { group };
  }
  return { buildBezel };
};
