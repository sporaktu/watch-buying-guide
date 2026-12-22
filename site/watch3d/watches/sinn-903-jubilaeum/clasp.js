import * as THREE from '../../vendor/three.module.js';
import { solveBand } from './band.js';
// PLACEHOLDER
export function buildClasp({ F }) {
  const group = new THREE.Group(), { L } = solveBand();
  const m = new THREE.Mesh(new THREE.BoxGeometry(18, 14.8, 3), F.tiPolished); m.position.set(0, L.seam[0], L.seam[1]); group.add(m);
  return { group };
}
