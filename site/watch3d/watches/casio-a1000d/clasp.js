// Placeholder: a box where the cover is.
import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export async function buildClasp({ F }) {
  const B = solveBand(), group = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(BAND.widthClasp, BAND.cover, 2.6), F.brushed);
  m.position.set(0, B.shift, B.seamZ);
  group.add(m);
  return { group };
}
