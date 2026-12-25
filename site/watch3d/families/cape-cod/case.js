// placeholder: a plain shape in the right place, replaced by the part's builder
import * as THREE from '../../vendor/three.module.js';
export default (size) => ({
  buildCase({ metals }) {
    const { D } = size, group = new THREE.Group(); group.name = 'case';
    for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(D.half - D.creaseX, D.bodyY * 2, 3); g.translate(s * (D.half + D.creaseX) / 2, 0, 5); group.add(new THREE.Mesh(g, metals.polish)); }
    for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(D.creaseX * 2, D.bodyY - D.openHalfY, 4); g.translate(0, s * (D.bodyY + D.openHalfY) / 2, 3); group.add(new THREE.Mesh(g, metals.polish)); }
    return { group };
  },
  buildCrown({ metals }) {
    const { D } = size, group = new THREE.Group(); group.name = 'crown';
    const g = new THREE.CylinderGeometry(D.crownR, D.crownR, D.crownX1 - D.crownX0, 32); g.rotateZ(Math.PI / 2); g.translate((D.crownX0 + D.crownX1) / 2, 0, D.crownZ); group.add(new THREE.Mesh(g, metals.polish));
    return { group };
  },
});
