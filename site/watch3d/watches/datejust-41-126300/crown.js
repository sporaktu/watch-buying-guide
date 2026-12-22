// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export async function buildCrown({ F }) {
  const group = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(D.crownR, D.crownR, D.crownX1 - D.crownX0, 32), F.case);
  m.rotation.z = Math.PI / 2;
  m.position.set((D.crownX0 + D.crownX1) / 2, 0, D.crownZ);
  group.add(m);
  return { group };
}
