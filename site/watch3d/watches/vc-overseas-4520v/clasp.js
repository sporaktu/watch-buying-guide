import * as THREE from '../../vendor/three.module.js';
import { solveBand } from './band.js';

export function buildClasp({ M }) {
  const group = new THREE.Group(), { L } = solveBand();
  const box = new THREE.Mesh(new THREE.BoxGeometry(18.05, 12.8, 3), M.brushed);
  box.position.set(0, L.seam[0], L.seam[1]);
  group.add(box);
  return { group };
}
