// Placeholder: hands.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

function buildHands({ metals, model }) {
  const group = new THREE.Group(), m = metals(model).trim.hand; group.name = 'hands';
  const hand = (name, len, w, z) => { const g = new THREE.Group(); g.name = name; const b = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.2), m); b.position.set(0, len / 2, z); g.add(b); group.add(g); return g; };
  const h = hand('hour', D.hourLen, 0.9, D.hourZ), n = hand('minute', D.minuteLen, 0.8, D.minuteZ), s = hand('seconds', D.secondsLen, 0.15, D.secondsZ);
  const T = 2 * Math.PI;
  return { group, tick(d) { const sec = d.getSeconds() + Math.floor(d.getMilliseconds() / 1000 * 7) / 7, min = d.getMinutes() + sec / 60; h.rotation.z = -T * ((d.getHours() % 12) + min / 60) / 12; n.rotation.z = -T * min / 60; s.rotation.z = -T * sec / 60; } };
}
export default { buildHands };
