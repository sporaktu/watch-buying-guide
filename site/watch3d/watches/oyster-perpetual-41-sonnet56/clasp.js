import * as THREE from '../../vendor/three.module.js';
import { solveBand } from './band.js';

// Placeholder: a box at the loop's seam.
export async function buildClasp({ M }) {
  const [y, z] = solveBand().L.seam;
  const group = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(16, 32, 3), M.brushed);
  box.position.set(0, y, z);
  group.add(box);
  return { group };
}
