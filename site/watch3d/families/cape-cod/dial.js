// placeholder: a plain shape in the right place, replaced by the part's builder
import * as THREE from '../../vendor/three.module.js';
export default (size) => ({ buildDial({ face, model }) {
  const { D } = size, group = new THREE.Group(); group.name = 'dial';
  const g = new THREE.PlaneGeometry(D.dialHalfX * 2, D.dialHalfY * 2); g.translate(0, 0, D.dialZ); group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: face(model).ground, roughness: 0.6 }))); return { group };
} });
