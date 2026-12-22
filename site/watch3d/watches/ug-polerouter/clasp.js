// STAND-IN: one flat block across the closed ends, so the page runs before this part is built.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';

export function buildClasp({ F }) {
  const group = new THREE.Group(), { L } = solveBand();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthClasp, 2 * BAND.head, 2.4), F.clasp);
  plate.position.set(0, 0, L.seam[1]);
  group.add(plate);
  return { group };
}
