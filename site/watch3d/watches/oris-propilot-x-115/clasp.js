// Placeholder: a level bar between the two last pins.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';
export function buildClasp({ F }) {
  const group = new THREE.Group(), { L } = solveBand(), z = L.seam[1];
  const m = new THREE.Mesh(new THREE.BoxGeometry(20, 2 * BAND.head - 3.2, 3), F.ti); m.position.z = z; group.add(m);
  return { group };
}
