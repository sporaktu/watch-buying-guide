// PLACEHOLDER, to be replaced
import * as THREE from '../../vendor/three.module.js';
export default (size) => {
  const { D } = size;
  function buildDial({ M }) {
    const group = new THREE.Group(), m = new THREE.Mesh(new THREE.CircleGeometry(D.dialR + 0.05, 160), M.ink);
    m.position.z = D.dialZ; group.add(m);
    return { group };
  }
  return { buildDial };
};
