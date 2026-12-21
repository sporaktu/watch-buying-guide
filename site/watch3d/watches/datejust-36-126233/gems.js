// PLACEHOLDER: plain shapes at the right sizes until this part's builder replaces the file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export function buildGems({ F }) {
  const group = new THREE.Group();
  for (const h of [1, 2, 4, 5, 6, 7, 8, 9, 10, 11]) {
    const a = Math.PI / 2 - h * Math.PI / 6;
    const m = new THREE.Mesh(new THREE.BoxGeometry(2 * D.setHalf, 2 * D.setHalf, D.setTop - D.dialZ), F.gold);
    m.position.set(D.gemR * Math.cos(a), D.gemR * Math.sin(a), (D.setTop + D.dialZ) / 2);
    m.rotation.z = a;
    group.add(m);
  }
  return { group };
}
