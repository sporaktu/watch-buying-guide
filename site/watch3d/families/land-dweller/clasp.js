import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import band from './band.js';

// PLACEHOLDER until the real part is built.
export default (size) => {
  const { D } = size;
  async function buildClasp({ M, F }) {
    const group = new THREE.Group(); group.name = 'clasp';
    { const o = new THREE.Mesh(lathe([[[0, 0], [2, 0], [2, 0.6], [0, 0.6]]]), F.polish); o.name = 'clasp plate'; group.add(o); }
    const B = size.part(band), S = B.solve(), p = S.pins[30]; group.position.set(0, p[0], p[1]);
    return { group };
  }
  return { buildClasp };
};
