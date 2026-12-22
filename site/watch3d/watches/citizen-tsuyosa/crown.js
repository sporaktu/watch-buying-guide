// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildCrown({ F, M }) {
  const group = new THREE.Group();
  const g = new THREE.CylinderGeometry(D.crownR, D.crownR, D.crownX1 - D.crownX0, 40).rotateZ(Math.PI / 2).translate((D.crownX0 + D.crownX1) / 2, 0, D.crownZ).rotateZ((90 - D.crownA) * Math.PI / 180); group.add(new THREE.Mesh(g, F.polished));
  return { group };
}
