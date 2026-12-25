// Placeholder, to be built.
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate } from '../../kit/geo.js';
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; }, group = (name, ...c) => { const g = new THREE.Group(); g.name = name; g.add(...c); return g; };
export default function (size) {
  const { D } = size;
  return { buildCrown: ({ metals, model }) => { const m = mesh(new THREE.CylinderGeometry(2.3, 2.3, 2.4, 16), metals.of(model.metal).crown, 'crown'); m.rotation.z = Math.PI / 2; m.position.set(16.8, 0, D.crownZ); return { group: group('crown', m) }; } };
}
