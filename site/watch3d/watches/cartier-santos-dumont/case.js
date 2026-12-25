// Placeholder, to be built.
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate } from '../../kit/geo.js';
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; }, group = (name, ...c) => { const g = new THREE.Group(); g.name = name; g.add(...c); return g; };
export default function (size) {
  const { D } = size;
  const full = (q) => [...q, ...q.slice().reverse().map(([x, y]) => [-x, y]), ...q.slice(1).map(([x, y]) => [-x, -y]), ...q.slice(1).reverse().map(([x, y]) => [x, -y])];
  return { buildCase: ({ metals, model }) => ({ group: group('case', mesh(bevelPlate(full(size.outline), 0.4, 4.9, 0.3), metals.of(model.metal).polished, 'body')) }) };
}
