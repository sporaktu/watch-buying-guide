// Placeholder, to be built.
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate } from '../../kit/geo.js';
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; }, group = (name, ...c) => { const g = new THREE.Group(); g.name = name; g.add(...c); return g; };
export default function (size) {
  const { D } = size;
  return { buildBack: ({ metals, model }) => ({ group: group('back', mesh(new THREE.BoxGeometry(2 * D.plateX, 2 * D.plateY, 0.6).translate(0, 0, -0.3), metals.of(model.metal).satin, 'plate')) }) };
}
