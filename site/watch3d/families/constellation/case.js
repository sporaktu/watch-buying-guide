// STAND-IN: replaced by the builder of the case.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
export default (size) => {
  const { D } = size;
  function buildCase({ metals, surface, model }) {
    const group = new THREE.Group(); group.name = 'case';
    group.add(new THREE.Mesh(lathe([[[D.dialR, 0], [D.flankR - 0.5, 0], [D.flankR - 0.3, D.coneZ ? 1 : D.caseTop - 0.6], [D.bezelR, D.caseTop], [0, D.dialZ - 0.6]]]), metals.steel[surface(model)]));
    const y = D.endY - 2, e = new THREE.Mesh(new THREE.BoxGeometry(2 * size.flankX(y), 5, D.endZ - 0.6), metals.steel[surface(model)]);
    for (const s of [1, -1]) { const m = e.clone(); m.position.set(0, s * (D.endY - 2.5), 0.6 + (D.endZ - 0.6) / 2); group.add(m); }
    return { group };
  }
  function buildCrown({ trim, model }) {
    const group = new THREE.Group(); group.name = 'crown';
    const m = new THREE.Mesh(new THREE.CylinderGeometry(D.crownR, D.crownR, D.crownX1 - D.crownX0, 40), trim(model).polished);
    m.rotation.z = Math.PI / 2; m.position.set((D.crownX0 + D.crownX1) / 2, 0, D.crownZ); group.add(m);
    return { group };
  }
  return { buildCase, buildCrown };
};
