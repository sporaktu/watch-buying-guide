// PLACEHOLDER: a plain stand-in so the watch loads; the real part replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export function buildHands({ F }) {
  const group = new THREE.Group(), small = new THREE.Group();
  const hand = (to, l, w, z, mat, x = 0, y = 0) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, l, z[1] - z[0]), mat); m.position.y = l / 2; g.position.set(x, y, (z[0] + z[1]) / 2); g.add(m); to.add(g); return g; };
  const hour = hand(group, D.hourL, 1.2, D.hourHand, F.rhodium), minute = hand(group, D.minuteL, 1, D.minuteHand, F.rhodium), run = hand(group, D.subL, 0.2, D.subHand, F.blued, -D.sub.x);
  const sec = hand(small, D.chronoL, 0.3, D.chronoHand, F.blued), min = hand(small, D.subL, 0.2, D.subHand, F.blued, D.sub.x), date = hand(small, D.dateL, 0.2, D.dateHand, F.rhodium, 0, D.moon.y);
  const T = Math.PI * 2;
  return { group, small, setChrono({ seconds, minutes }) { sec.rotation.z = -seconds * T / 360; min.rotation.z = -minutes * T / 360; },
    tick(d) { const s = d.getSeconds() + Math.floor(d.getMilliseconds() / 125) / 8, m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60; hour.rotation.z = -h / 12 * T; minute.rotation.z = -m / 60 * T; run.rotation.z = -s / 60 * T; date.rotation.z = -(d.getDate() % 31) / 31 * T; } };
}
