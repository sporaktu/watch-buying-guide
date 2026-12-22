// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export async function buildHands({ F }) {
  const group = new THREE.Group(), hands = [[D.hourL, D.hourTail, D.hourW, D.hourZ], [D.minuteL, D.minuteTail, D.minuteW, D.minuteZ], [D.secondL, D.secondTail, 0.25, D.secondZ]].map(([l, t, w, z]) => {
    const h = new THREE.Group(); h.add(new THREE.Mesh(new THREE.BoxGeometry(w, l + t, 0.15).translate(0, (l - t) / 2, z + 0.08), F.hand)); group.add(h); return h; });
  const tick = (d) => { const s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = d.getHours() + m / 60; [h * 30, m * 6, s * 6].forEach((a, i) => { hands[i].rotation.z = -a * Math.PI / 180; }); };
  return { group, tick };
}
