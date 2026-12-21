import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

// Placeholder.
export async function buildClasp({ M }) {
  const group = new THREE.Group();
  group.name = 'clasp';
  const m = new THREE.Mesh(new THREE.BoxGeometry(17.9, 36.5, 3), M.brushed);
  m.position.set(0, (BAND.head - BAND.head6) / 2, solveBand().claspZ);
  group.add(m);
  return { group };
}
