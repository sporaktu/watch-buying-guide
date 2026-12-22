// STAND-IN: replaced by the real part.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildHands({ F }) {
  const group = new THREE.Group(), DEG = Math.PI / 180;
  const mk = (len, w, z, mat, name) => { const h = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.2), mat); b.position.set(0, len / 2, z - 0.1); h.add(b); h.name = name; group.add(h); return h; };
  const h = mk(D.hourLen, 1.8, D.hourZ, F.hand, 'hour'), m = mk(D.minuteLen, 1.4, D.minuteZ, F.hand, 'minute'), s = mk(D.secondsLen, 0.25, D.secondsZ, F.seconds, 'seconds');
  return { group, tick(date) {
    const sec = date.getSeconds() + Math.floor(date.getMilliseconds() / 1000 * 6) / 6, min = date.getMinutes() + sec / 60, hr = (date.getHours() % 12) + min / 60;
    h.rotation.z = -hr * 30 * DEG; m.rotation.z = -min * 6 * DEG; s.rotation.z = -sec * 6 * DEG;
  } };
}
