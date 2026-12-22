// Placeholder: three plain bars that tell the time.
import * as THREE from '../../vendor/three.module.js';
import { D, DEG } from './dims.js';

export async function buildHands({ F }) {
  const group = new THREE.Group(); group.name = 'hands';
  const bar = (len, w, z) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.2), F.hand); m.position.set(0, len / 2, z + 3); g.add(m); group.add(g); return g; };
  const h = bar(D.hourLen, 1.4, D.hourZ[0]), m = bar(D.minuteLen, 1.2, D.minuteZ[0]), s = bar(D.secLen, 0.3, D.secZ[0]);
  return { group, tick(d) { const sec = d.getSeconds(), min = d.getMinutes() + sec / 60; s.rotation.z = -sec * 6 * DEG; m.rotation.z = -min * 6 * DEG; h.rotation.z = -(d.getHours() % 12 + min / 60) * 30 * DEG; } };
}
