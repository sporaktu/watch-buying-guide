// Placeholder, to be built.
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate } from '../../kit/geo.js';
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; }, group = (name, ...c) => { const g = new THREE.Group(); g.name = name; g.add(...c); return g; };
export default function (size) {
  const { D } = size;
  return { buildStrap: ({ M }) => ({ group: group('strap', mesh(new THREE.BoxGeometry(D.strapW, 6, 3).translate(0, 20, 0), M.dark, 'strap')) }) };
}
