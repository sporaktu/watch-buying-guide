// Placeholder: discs for the jewels.
import * as THREE from '../../vendor/three.module.js';
import { JEWELS } from './movement-parts.js';

export function buildTrain({ M }) {
  const group = new THREE.Group();
  for (const j of Object.values(JEWELS)) { const m = new THREE.Mesh(new THREE.CircleGeometry(j.r, 32), M.red); m.position.set(j.at[0], j.at[1], 0.03); group.add(m); }
  return { group };
}
