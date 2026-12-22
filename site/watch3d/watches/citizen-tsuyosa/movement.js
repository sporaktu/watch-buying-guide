// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildMovement({ F, M }) {
  const group = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CircleGeometry(D.movR, 96).rotateY(Math.PI).translate(0, 0, D.movTop - D.movT + 0.6), F.brushed); group.add(m);
  return { group };
}
