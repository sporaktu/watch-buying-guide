// PLACEHOLDER: a simple body of the right size, until its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export async function buildClasp({ F }) {
  const { clasp } = solveBand(), group = new THREE.Group(), [y, z] = clasp.at(0.5);
  const m = new THREE.Mesh(new THREE.BoxGeometry(BAND.coverW, BAND.coverLen, 3), F.brushed);
  m.position.set(0, y, z);
  group.add(m);
  return { group };
}
