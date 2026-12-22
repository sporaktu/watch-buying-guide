// PLACEHOLDER: three plain bars that already keep the time, until the part is built.
import * as THREE from '../../vendor/three.module.js';
import { D, HANDS } from './dims.js';
export async function buildHands({ F }) {
  const group = new THREE.Group(), hands = {};
  for (const [name, len, w, z] of [['hour', HANDS.hour.tip, 1.6, D.hourZ], ['minute', HANDS.minute.tip, 1.2, D.minuteZ], ['seconds', HANDS.seconds.tip, 0.2, D.secondsZ]]) {
    const h = new THREE.Group(), bar = new THREE.Mesh(new THREE.BoxGeometry(w, len, z[1] - z[0]), F.silver);
    bar.position.set(0, len / 2, (z[0] + z[1]) / 2); h.name = name; h.add(bar); group.add(h); hands[name] = h;
  }
  return {
    group,
    tick(date) {
      const s = date.getSeconds() + date.getMilliseconds() / 1000, m = date.getMinutes() + s / 60, h = date.getHours() % 12 + m / 60;
      hands.seconds.rotation.z = -s * Math.PI / 30; hands.minute.rotation.z = -m * Math.PI / 30; hands.hour.rotation.z = -h * Math.PI / 6;
    },
  };
}
