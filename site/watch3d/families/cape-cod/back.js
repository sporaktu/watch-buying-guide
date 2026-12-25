// placeholder: a plain shape in the right place, replaced by the part's builder
import * as THREE from '../../vendor/three.module.js';
export default (size) => ({ buildBack({ metals }) {
  const { D } = size, group = new THREE.Group(); group.name = 'back';
  const g = new THREE.BoxGeometry(D.plateHalfX * 2, D.plateHalfY * 2, D.plateThick); g.translate(0, 0, D.plateThick / 2); group.add(new THREE.Mesh(g, metals.polish)); return { group };
} });
