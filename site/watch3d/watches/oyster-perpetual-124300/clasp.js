import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export async function buildClasp({ M }) {
  const { L } = solveBand();
  const group = new THREE.Group();
  group.name = 'clasp';
  const m = new THREE.Mesh(new THREE.BoxGeometry(17.6, BAND.head * 2, 3), M.brushed);
  m.position.set(0, L.seam[0], L.seam[1]);
  group.add(m);
  return { group };
}
