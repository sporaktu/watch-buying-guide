// Placeholder, to be built.
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate } from '../../kit/geo.js';
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; }, group = (name, ...c) => { const g = new THREE.Group(); g.name = name; g.add(...c); return g; };
export default function (size) {
  const { D } = size;
  return { buildHands: ({ metals }) => { const h = group('hour', mesh(new THREE.BoxGeometry(0.5, D.hourLen, 0.1).translate(0, D.hourLen / 2, D.hourZ), metals.steel.polished, 'hour')), n = group('minute', mesh(new THREE.BoxGeometry(0.4, D.minuteLen, 0.1).translate(0, D.minuteLen / 2, D.minuteZ), metals.steel.polished, 'minute')); return { group: group('hands', h, n), tick(d) { const m = d.getMinutes() + d.getSeconds() / 60; n.rotation.z = -m * Math.PI / 30; h.rotation.z = -(d.getHours() % 12 + m / 60) * Math.PI / 6; } }; } };
}
