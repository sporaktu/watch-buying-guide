// PLACEHOLDER, to be replaced by the hands builder.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
const bar = (len, w, z, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.12), mat), g = new THREE.Group(); m.position.set(0, len / 2, z); g.add(m); return g; };
export function buildHands({ F }) {
  const g = new THREE.Group(), h = bar(D.hourLen, 1, D.hourZ0, F.rhodium), m = bar(D.minuteLen, 0.8, D.minuteZ0, F.rhodium), s = bar(D.subHandLen, 0.4, D.subHandZ0, F.rhodium);
  h.name = 'hour'; m.name = 'minute'; s.name = 'seconds'; s.position.set(D.subX, D.subY, 0); g.add(h, m, s);
  const tick = (d) => {
    const sec = d.getSeconds() + d.getMilliseconds() / 1000, min = d.getMinutes() + sec / 60, hr = d.getHours() % 12 + min / 60;
    h.rotation.z = -hr * Math.PI / 6; m.rotation.z = -min * Math.PI / 30; s.rotation.z = -sec * Math.PI / 30;
  };
  return { group: g, tick };
}
