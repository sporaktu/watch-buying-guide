// STAND-IN for the crown.
import * as THREE from '../../vendor/three.module.js';
export default (size) => ({
  buildCrown({ metal, model }) {
    const D = size.of(model), F = metal(model), group = new THREE.Group(); group.name = 'crown';
    const c = (r0, r1, x0, x1, m) => { const g = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, x1 - x0, 32), m); g.rotation.z = -Math.PI / 2; g.position.set((x0 + x1) / 2, 0, D.crownZ); group.add(g); };
    c(D.crownR, D.crownR, D.outerX - 0.2, D.crownX1, F.polished); c(D.coneR0, D.coneR1, D.crownX1, D.crownX2, F.polished);
    c(D.stoneR, 0.3, D.crownX2 - 0.1, D.crownX3, new THREE.MeshPhysicalMaterial({ color: 0x0b3f8a, roughness: 0.05 }));
    return { group };
  },
});
