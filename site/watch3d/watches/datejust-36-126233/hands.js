// PLACEHOLDER: plain shapes at the right sizes until this part's builder replaces the file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export function buildHands({ F }) {
  const group = new THREE.Group();
  const hand = (len, tail, w, z) => {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, len + tail, 0.1), F.gold);
    m.position.set(0, (len - tail) / 2, z - 0.05);
    g.add(m); group.add(g);
    return g;
  };
  const h = hand(D.hourLen, D.hourTail, D.hourW, D.hourZ), m = hand(D.minuteLen, D.minuteTail, D.minuteW, D.minuteZ), s = hand(D.secondsLen, D.secondsTail, 0.15, D.secondsZ);
  const DEG = Math.PI / 180;
  const tick = (date) => {
    const sec = date.getSeconds() + Math.floor(date.getMilliseconds() / 125) / 8, min = date.getMinutes() + sec / 60, hr = date.getHours() % 12 + min / 60;
    h.rotation.z = -hr * 30 * DEG; m.rotation.z = -min * 6 * DEG; s.rotation.z = -sec * 6 * DEG;
  };
  return { group, tick };
}
