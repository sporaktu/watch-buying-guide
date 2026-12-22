// PLACEHOLDER: replaced by the part's builder.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export function buildHands({ F }) {
  const group = new THREE.Group(), hands = [['hour', 9.12, 1.17, D.hourZ], ['minute', 12.9, 1.05, D.minuteZ], ['seconds', 13.4, 0.3, D.secondsZ]].map(([name, l, w, z]) => {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.12), F.hand);
    m.position.set(0, l / 2, z + 0.06); g.name = name; g.add(m); group.add(g); return g;
  });
  const tick = (date) => {
    const s = Math.floor((date.getSeconds() + date.getMilliseconds() / 1000) * 8) / 8, m = date.getMinutes() + s / 60, h = (date.getHours() % 12) + m / 60, k = -Math.PI / 180;
    hands[0].rotation.z = h * 30 * k; hands[1].rotation.z = m * 6 * k; hands[2].rotation.z = s * 6 * k;
  };
  return { group, tick };
}
