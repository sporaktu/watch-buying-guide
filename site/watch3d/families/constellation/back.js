// STAND-IN: replaced by the builder of the back.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
export default (size) => {
  const { D } = size;
  function buildBack({ metals }) {
    const group = new THREE.Group(); group.name = 'back';
    group.add(new THREE.Mesh(lathe([[[0, D.backZ], [D.backR * 0.7, D.backZ], [D.backR, 0], [0, 0.1]]]), metals.steel.satin));
    return { group };
  }
  return { buildBack };
};
