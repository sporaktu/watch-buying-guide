// PLACEHOLDER: replaced by its builder. The contract is in index.js.
import * as THREE from '../../vendor/three.module.js';
export async function buildHands({ F, D }) {
  const group = new THREE.Group(); group.name = 'hands';
  const hand = (name, len, z) => { const g = new THREE.Group(), o = new THREE.Mesh(new THREE.BoxGeometry(0.4, len, D.handT), F.hand); o.position.set(0, len / 2, z + D.handT / 2); g.name = name; g.add(o); group.add(g); return g; };
  const h = hand('hour', D.hourL, D.hourZ), m = hand('minute', D.minuteL, D.minuteZ);
  return { group, tick(date) { const t = date.getHours() % 12 * 3600 + date.getMinutes() * 60 + date.getSeconds() + date.getMilliseconds() / 1000; h.rotation.z = -t / 43200 * 2 * Math.PI; m.rotation.z = -(t % 3600) / 3600 * 2 * Math.PI; } };
}
