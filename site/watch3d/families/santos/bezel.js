// Placeholder, to be built.
import * as THREE from '../../vendor/three.module.js';
import { extrude, bevelPlate } from '../../kit/geo.js';
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; }, group = (name, ...c) => { const g = new THREE.Group(); g.name = name; g.add(...c); return g; };
export default function (size) {
  const { D } = size;
  const full = (q) => [...q, ...q.slice().reverse().map(([x, y]) => [-x, y]), ...q.slice(1).map(([x, y]) => [-x, -y]), ...q.slice(1).reverse().map(([x, y]) => [x, -y])];
  return {
    buildBezel: ({ metals, model }) => ({ group: group('bezel', mesh(bevelPlate(full(size.bezelLine), 4.4, 4.7, 0.2), metals.of(model.metal).bezel, 'plate')) }),
    buildCrystal: ({ M }) => ({ group: group('crystal', mesh(new THREE.PlaneGeometry(2 * D.openX, 2 * D.openY).translate(0, 0, D.glassTop - 1.2), M.crystal, 'crystal top')) }),
  };
}
