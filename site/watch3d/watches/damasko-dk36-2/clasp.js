// Placeholder: replaced by the real part.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';

export async function buildClasp({ F }) {
  const group = new THREE.Group(), { L } = solveBand();
  const m = new THREE.Mesh(new THREE.BoxGeometry(BAND.claspWidth, BAND.claspLength, 5), F.blast);
  m.position.set(0, L.clasp.y, L.clasp.z); group.add(m);
  return { group };
}
