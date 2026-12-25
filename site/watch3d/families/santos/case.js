// Placeholder, to be built.
import * as THREE from '../../vendor/three.module.js';
import { extrude, bevelPlate } from '../../kit/geo.js';
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; }, group = (name, ...c) => { const g = new THREE.Group(); g.name = name; g.add(...c); return g; };
export default function (size) {
  const { D } = size;
  const full = (q) => [...q, ...q.slice().reverse().map(([x, y]) => [-x, y]), ...q.slice(1).map(([x, y]) => [-x, -y]), ...q.slice(1).reverse().map(([x, y]) => [x, -y])];
  return {
    buildCase: ({ metals, model }) => ({ group: group('case', mesh(bevelPlate(full(size.outline), 0.7, 5, 0.6), metals.of(model.metal).polished, 'body')) }),
    buildCrown: ({ metals, model }) => { const m = mesh(new THREE.CylinderGeometry(D.crownR, D.crownR, D.crownX1 - D.crownX0, 7), metals.of(model.metal).crown, 'crown'); m.rotation.z = Math.PI / 2; m.position.set((D.crownX0 + D.crownX1) / 2, 0, D.crownZ); return { group: group('crown', m) }; },
  };
}
