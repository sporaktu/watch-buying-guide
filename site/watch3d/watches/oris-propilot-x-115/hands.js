// Placeholder: hands as plain bars.
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildHands({ F }) {
  const group = new THREE.Group();
  const bar = (name, l, w, z0, z1, x = 0, y = 0) => { const m = new THREE.Mesh(bevelPlate([[-w, -1.5], [w, -1.5], [w, l - 1], [0, l], [-w, l - 1]], z0, z1, 0.1), F.lume); m.name = name; m.position.set(x, y, 0); group.add(m); return m; };
  const h = bar('hour', D.hourLen, 0.9, D.hourZ, D.hourTop), m = bar('minute', D.minuteLen, 0.7, D.minuteZ, D.minuteTop), s = bar('small seconds', D.secHand, 0.3, D.secHandZ, D.secHandTop, D.secX, D.secY);
  const tick = (d) => { const S = d.getSeconds() + d.getMilliseconds() / 1000, M = d.getMinutes() + S / 60, H = d.getHours() % 12 + M / 60; s.rotation.z = -S * Math.PI / 30; m.rotation.z = -M * Math.PI / 30; h.rotation.z = -H * Math.PI / 6; };
  return { group, tick };
}
