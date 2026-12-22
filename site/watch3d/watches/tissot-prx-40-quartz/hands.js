// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export async function buildHands({ F }) {
  const group = new THREE.Group(), T = Math.PI * 2, hand = (name, len, tail, w, z) => {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, len + tail, 0.15), F.rhodium);
    g.name = name; m.position.set(0, (len - tail) / 2, z); g.add(m); group.add(g); return g;
  };
  const h = hand('hour', D.hourLen, D.hourTail, D.hourW, D.hourZ), m = hand('minute', D.minuteLen, D.minuteTail, D.minuteW2, D.minuteZ), s = hand('seconds', D.secondsLen, D.secondsTail, D.secondsW, D.secondsZ);
  return { group, tick(date) { const q = date.getSeconds(), u = date.getMinutes() + q / 60; s.rotation.z = -T * q / 60; m.rotation.z = -T * u / 60; h.rotation.z = -T * (date.getHours() % 12 + u / 60) / 12; } };
}
