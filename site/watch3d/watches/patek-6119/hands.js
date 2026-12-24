// Placeholder.
import * as THREE from '../../vendor/three.module.js';

export function buildHands({ F, D }) {
  const group = new THREE.Group(); group.name = 'hands';
  const bar = (name, len, z) => { const g = new THREE.Group(); g.name = name; const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, len, D.handT), F.gold); m.position.set(0, len / 2, z + D.handT / 2); g.add(m); group.add(g); return g; };
  const h = bar('hour', D.hourL, D.hourZ), m = bar('minute', D.minuteL, D.minuteZ), s = bar('seconds', D.secL, D.secZ - 0.1); s.position.y = D.subY;
  const tick = (d) => { const mi = d.getMinutes() + d.getSeconds() / 60; m.rotation.z = -mi / 30 * Math.PI; h.rotation.z = -(d.getHours() % 12 + mi / 60) / 6 * Math.PI; s.rotation.z = -d.getSeconds() / 30 * Math.PI; };
  return { group, tick };
}
