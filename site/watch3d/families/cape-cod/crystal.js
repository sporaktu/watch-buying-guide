// placeholder: a plain shape in the right place, replaced by the part's builder
import * as THREE from '../../vendor/three.module.js';
export default (size) => ({ buildCrystal({ M }) {
  const { D } = size, group = new THREE.Group(); group.name = 'crystal';
  const g = new THREE.PlaneGeometry(D.openHalfX * 2, D.openHalfY * 2); g.translate(0, 0, D.glassZ); const m = new THREE.Mesh(g, M.crystal); m.name = 'crystal'; group.add(m); return { group };
} });
