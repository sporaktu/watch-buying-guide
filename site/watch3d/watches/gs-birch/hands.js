// PLACEHOLDER: plain bars of the right size. Its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { D, HANDS } from './dims.js';
export async function buildHands({ F }) {
  const group = new THREE.Group(), hands = {};
  for (const [name, z] of [['hour', D.hourZ], ['minute', D.minuteZ], ['seconds', D.secondsZ]]) {
    const h = HANDS[name], w = h.wide || 0.2, m = new THREE.Mesh(new THREE.BoxGeometry(w, h.tip + h.tail, z[1] - z[0]).translate(0, (h.tip - h.tail) / 2, (z[0] + z[1]) / 2), F.silver);
    m.name = `${name} hand`;
    group.add(m); hands[name] = m;
  }
  return { group, tick(d) {
    const s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60;
    hands.hour.rotation.z = -h * Math.PI / 6; hands.minute.rotation.z = -m * Math.PI / 30; hands.seconds.rotation.z = -s * Math.PI / 30;
  } };
}
