// Placeholder: a plate.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export async function buildBack({ F }) {
  const group = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(D.back.plateW, D.back.plateH, -D.backZ), F.brushed);
  m.position.z = D.backZ / 2;
  group.add(m);
  return { group };
}
