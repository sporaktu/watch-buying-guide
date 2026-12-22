import * as THREE from '../../vendor/three.module.js';
import { solveBand } from './band.js';

export async function buildClasp({ M }) {
  const group = new THREE.Group(), [y, z] = solveBand().halves[0].seam, m = new THREE.Mesh(new THREE.BoxGeometry(17, 38, 4), M.brushed);
  m.position.set(0, y, z); group.add(m);
  return { group };
}
