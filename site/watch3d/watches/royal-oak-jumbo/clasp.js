import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';
export async function buildClasp({ F }) {
  const group = new THREE.Group(), { L } = solveBand();
  const m = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthClasp, 2 * BAND.head, BAND.thickClasp), F.polished);
  m.position.set(0, 0, L.seam[1]); group.add(m);
  return { group };
}
