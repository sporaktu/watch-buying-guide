// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export async function buildClasp({ F }) {
  const group = new THREE.Group(), { L } = solveBand();
  group.name = 'clasp';
  const box = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthClasp, BAND.coverLen, 2), F.tiSatin);
  box.position.set(0, L.seam[0], L.seam[1]);
  group.add(box);
  return { group };
}
