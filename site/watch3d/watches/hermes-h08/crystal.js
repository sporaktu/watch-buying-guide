// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export function buildCrystal({ M }) {
  const group = new THREE.Group(), g = new THREE.CircleGeometry(D.glassTopR, 96); g.translate(0, 0, D.glassEdgeZ);
  const m = new THREE.Mesh(g, M.crystal); m.name = 'crystal top'; group.add(m);
  return { group };
}
