// Placeholder: a plain bar between the last two screws, until the real clasp lands.
import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export async function buildClasp({ F }) {
  const group = new THREE.Group();
  group.name = 'clasp';
  const [y, z] = solveBand().halves[0].seam, m = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthClasp, 2 * BAND.head, 3), F.ti);
  m.position.set(0, y, z);
  group.add(m);
  return { group };
}
