// Placeholder: three bars.
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildHands({ F }) {
  const group = new THREE.Group();
  const hand = (name, w, len, tail, z, mat) => { const m = new THREE.Mesh(bevelPlate([[-w, -tail], [w, -tail], [w * 0.4, len], [-w * 0.4, len]], z - 0.12, z, 0.05, { under: true }), mat); m.name = name; group.add(m); return m; };
  const h = hand('hour', 1, D.hourLen, D.hourTail, D.hourZ, F.black), m = hand('minute', 0.8, D.minuteLen, D.minuteTail, D.minuteZ, F.black), s = hand('seconds', 0.3, D.secondsLen, D.secondsTail, D.secondsZ, F.orange);
  return { group, tick(date) {
    const sec = Math.floor((date.getSeconds() + date.getMilliseconds() / 1000) * 7) / 7, min = date.getMinutes() + sec / 60, hr = (date.getHours() % 12) + min / 60;
    h.rotation.z = -hr * Math.PI / 6; m.rotation.z = -min * Math.PI / 30; s.rotation.z = -sec * Math.PI / 30;
  } };
}
