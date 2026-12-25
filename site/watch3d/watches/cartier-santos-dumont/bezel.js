// Placeholder, to be built.
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate } from '../../kit/geo.js';
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; }, group = (name, ...c) => { const g = new THREE.Group(); g.name = name; g.add(...c); return g; };
export default function (size) {
  const { D } = size;
  return { buildBezel: ({ metals, model }) => ({ group: group('bezel', mesh(new THREE.BoxGeometry(28.8, 28.8, 0.3).translate(0, 0, 3.6), metals.of(model.metal).bezel, 'bezel')) }), buildCrystal: ({ M }) => ({ group: group('crystal', mesh(new THREE.PlaneGeometry(2 * D.openX, 2 * D.openY).translate(0, 0, 6), M.crystal, 'crystal')) }) };
}
