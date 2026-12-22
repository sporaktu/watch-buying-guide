// PLACEHOLDER: a plain cover, until the part is built.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';
export function buildClasp({ M }) {
  const group = new THREE.Group(), { L } = solveBand();
  const m = new THREE.Mesh(new THREE.BoxGeometry(BAND.coverWidth, 2 * BAND.head, BAND.thickness), M.brushed);
  m.position.set(0, 0, L.seam[1]); group.add(m);
  return { group };
}
