// PLACEHOLDER: plain bars that tell the time.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export function buildHands({ F }) {
  const group = new THREE.Group(); group.name = 'hands';
  const hand = (name, len, w, t, z, y = 0) => { const p = new THREE.Group(), g = new THREE.BoxGeometry(w, len, t); g.translate(0, len / 2, t / 2); p.add(new THREE.Mesh(g, F.hand)); p.name = name; p.position.set(0, y, z); group.add(p); return p; };
  const h = hand('hour', D.hourLen, 0.8, D.hourT, D.hourZ), m = hand('minute', D.minuteLen, 0.6, D.minuteT, D.minuteZ), s = hand('seconds', D.secondLen, 0.2, D.secondT, D.secondZ, D.subY);
  const tick = (date) => {
    const sec = date.getSeconds() + Math.floor(date.getMilliseconds() / 200) / 5, min = date.getMinutes() + sec / 60, hour = date.getHours() % 12 + min / 60;
    s.rotation.z = -sec * Math.PI / 30; m.rotation.z = -min * Math.PI / 30; h.rotation.z = -hour * Math.PI / 6;
  };
  return { group, tick };
}
