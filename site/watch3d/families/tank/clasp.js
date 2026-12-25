// STAND-IN for the clasp.
import * as THREE from '../../vendor/three.module.js';
export default (size) => ({
  buildClasp({ metal, model }) {
    const B = size.bracelet(model), group = new THREE.Group(); group.name = 'clasp';
    const m = new THREE.Mesh(new THREE.BoxGeometry(B.spec.plateW - 1, 30, 1), metal(model).satin); m.position.set(0, 0, B.middle.P[1] + B.spec.padT / 2 + 0.6); group.add(m);
    return { group };
  },
});
