// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export function buildHands({ face }) {
  const group = new THREE.Group(), hands = [[D.hourL, D.hourW, D.hourZ, face.hand], [D.minL, D.minW, D.minZ, face.hand], [D.secL, 0.4, D.secZ, face.second]].map(([l, w, z, c], i) => {
    const g = new THREE.BoxGeometry(w, l, 0.2); g.translate(0, l / 2, z + 0.1);
    const o = new THREE.Group(); o.name = ['hour', 'minute', 'seconds'][i]; o.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }))); group.add(o); return o;
  });
  const tick = (d) => {
    const s = d.getSeconds() + Math.floor(d.getMilliseconds() / 1000 * D.beats) / D.beats, m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60;
    [h / 12, m / 60, s / 60].forEach((t, i) => { hands[i].rotation.z = -t * 2 * Math.PI; });
  };
  return { group, tick };
}
