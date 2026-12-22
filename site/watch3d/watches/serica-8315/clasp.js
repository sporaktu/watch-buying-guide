// Placeholder: plate, carriage and sleeve as plain slabs.
import * as THREE from '../../vendor/three.module.js';
import { BRACELET, solveBand } from './band.js';
export function buildClasp({ M }) {
  const group = new THREE.Group(), L = solveBand();
  for (const [c, w, t] of [[L.plate, 17.4, 1.2], [L.carriage, 18.6, 1.6], [L.sleeve, 17.2, 1.4]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, c.length, t), M.polished);
    m.position.set(0, c.mid[0], c.mid[1]); m.rotation.x = c.heading; group.add(m);
  }
  return { group };
}
