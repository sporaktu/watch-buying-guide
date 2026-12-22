// Placeholder: a plain plate where the clasp lies, until the real part lands.
import * as THREE from '../../vendor/three.module.js';
import { solveBand } from './band.js';

export function buildClasp({ M }) {
  const group = new THREE.Group(), band = solveBand();
  group.name = 'clasp';
  const [y, z] = band.at((band.clasp.s0 + band.clasp.s1) / 2, 2.6), o = new THREE.Mesh(new THREE.BoxGeometry(20, 14, 0.4), M.brushed);
  o.position.set(0, y, z);
  group.add(o);
  return { group };
}
