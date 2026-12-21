import * as THREE from '../../vendor/three.module.js';
import { CLASP } from './dims.js';
import { solveBand } from './band.js';

export async function buildClasp({ F }) {
  const group = new THREE.Group();
  group.name = 'clasp';
  const [y, z] = solveBand().L.seam;
  const m = new THREE.Mesh(new THREE.BoxGeometry(CLASP.width, 49.6, 3), F.ti);
  m.position.set(0, y, z);
  group.add(m);
  return { group };
}
