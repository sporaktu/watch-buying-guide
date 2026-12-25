// Placeholder, to be built.
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate } from '../../kit/geo.js';
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; }, group = (name, ...c) => { const g = new THREE.Group(); g.name = name; g.add(...c); return g; };
export default function (size) {
  const { D } = size;
  return { buildBuckle: ({ metals, model }) => ({ group: group('buckle', mesh(new THREE.BoxGeometry(18, 6, 1).translate(0, 0, -50), metals.buckle(model.metal).polished, 'buckle')) }) };
}
