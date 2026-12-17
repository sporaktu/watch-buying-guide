// Placeholder for clasp.js — replaced by Clasp Builder.
import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export function buildClasp({ M }) {
  const { L } = solveBand();
  const group = new THREE.Group();
  group.name = 'clasp';
  const box = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthClasp + 1.6, BAND.head * 1.4, 3.2), M.brushed);
  box.position.set(0, L.seam[0], L.seam[1]);
  group.add(box);
  return { group };
}
