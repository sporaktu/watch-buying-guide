// PLACEHOLDER: a box at the loop's seam. The real part replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { solveBand } from './band.js';

export async function buildClasp({ M }) {
  const group = new THREE.Group();
  group.name = 'clasp';
  const [y, z] = solveBand().L.seam;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(14, 10, 3), M.brushed);
  mesh.position.set(0, y, z);
  group.add(mesh);
  return { group };
}
