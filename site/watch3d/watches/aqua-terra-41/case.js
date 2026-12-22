// Placeholder: a drum of the right size, four blocks for lugs and a stub crown.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildCase({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[18.4, 0], [D.caseR, 0]], [[D.caseR, 0], [D.caseR, D.caseTop]], [[D.caseR, D.caseTop], [18.4, D.caseTop]]]), M.brushed));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(3.4, 9, 3.4), M.polished);
    m.position.set(sx * 11.75, sy * (D.lugTipY - 4.6), 2); m.rotation.x = sy * -0.35; group.add(m);
  }
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(D.crownR1, D.crownR0, D.crownX1 - D.crownX0, 30), M.polished);
  crown.rotation.z = -Math.PI / 2; crown.position.set((D.crownX0 + D.crownX1) / 2, 0, D.crownZ); group.add(crown);
  return { group };
}
