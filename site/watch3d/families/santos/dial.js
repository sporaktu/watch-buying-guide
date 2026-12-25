// Placeholder, to be built.
import * as THREE from '../../vendor/three.module.js';
import { extrude, bevelPlate } from '../../kit/geo.js';
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; }, group = (name, ...c) => { const g = new THREE.Group(); g.name = name; g.add(...c); return g; };
export default function (size) {
  const { D } = size;
  return { buildDial: () => ({ group: group('dial', mesh(new THREE.PlaneGeometry(2 * D.dialX, 2 * D.dialY).translate(0, 0, D.dialZ), new THREE.MeshStandardMaterial({ color: 0xeeeeee }), 'dial')) }) };
}
