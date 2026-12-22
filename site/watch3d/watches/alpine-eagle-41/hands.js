// Stand-in. Replaced by the hands' builder.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export async function buildHands({ F }) {
  const group = new THREE.Group(), H = {};
  for (const [n, len, w, z, t] of [['hour', D.hourLen, 1, D.hourZ, D.hourT], ['minute', D.minuteLen, 1, D.minuteZ, D.minuteT], ['seconds', D.secondsLen, 0.15, D.secondsZ, D.secondsT]]) { const g = new THREE.BoxGeometry(w, len + 2, t); g.translate(0, len / 2 - 1, z - t / 2); H[n] = new THREE.Mesh(g, F.rhodium); H[n].name = n; group.add(H[n]); }
  const tick = (d) => { const s = Math.floor((d.getSeconds() + d.getMilliseconds() / 1000) * 8) / 8, m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60; H.seconds.rotation.z = -s * Math.PI / 30; H.minute.rotation.z = -m * Math.PI / 30; H.hour.rotation.z = -h * Math.PI / 6; };
  return { group, tick };
}
