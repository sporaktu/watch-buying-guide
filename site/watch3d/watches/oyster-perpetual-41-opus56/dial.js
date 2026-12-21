import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { GREEN } from './finish.js';

export async function buildDial({ F }) {
  const group = new THREE.Group();
  const m = F.lacquer.clone(); m.color.set(GREEN);
  const plate = new THREE.Mesh(new THREE.CircleGeometry(D.ledgeR, 96), m);
  plate.position.z = D.caseTop + 0.05;
  group.add(plate);
  return { group };
}
