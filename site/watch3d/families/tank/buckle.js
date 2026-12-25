// STAND-IN for the buckle.
import * as THREE from '../../vendor/three.module.js';
export default (size) => ({
  buildBuckle({ metal, model }) {
    const S = size.strap(model), q = S.loop(S.uP), group = new THREE.Group(); group.name = 'buckle';
    const m = new THREE.Mesh(new THREE.BoxGeometry(S.o.end + 3, 1.3, 1.3), metal(model).polished); m.position.set(0, q.P[0], q.P[1]); group.add(m);
    return { group };
  },
});
