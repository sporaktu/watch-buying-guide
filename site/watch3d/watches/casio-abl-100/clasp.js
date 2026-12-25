// PLACEHOLDER: the clasp as a plain box.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';
export async function buildClasp({ B }) {
  const group = new THREE.Group(), z = solveBand().seamShort, m = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthClasp, 2 * BAND.head, 3), B.slider.fold);
  m.position.set(0, 0, z); group.add(m);
  return { group };
}
