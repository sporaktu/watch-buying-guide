// STAND-IN for the case back.
import * as THREE from '../../vendor/three.module.js';
export default (size) => ({
  buildBack({ metal, model }) {
    const D = size.of(model), group = new THREE.Group(); group.name = 'back';
    const m = new THREE.Mesh(new THREE.BoxGeometry(2 * D.backX, 2 * D.backY, -D.backZ), metal(model).brushed); m.position.z = D.backZ / 2; group.add(m);
    return { group };
  },
});
