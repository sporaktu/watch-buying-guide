// Placeholder, to be built.
import * as THREE from '../../vendor/three.module.js';
import { extrude, bevelPlate } from '../../kit/geo.js';
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; }, group = (name, ...c) => { const g = new THREE.Group(); g.name = name; g.add(...c); return g; };
export default function (size) {
  const { D } = size;
  return { buildBuckle: ({ M }) => ({ group: group('buckle', mesh(new THREE.BoxGeometry(D.bandW, 6, 3).translate(0, 24, -1), M.dark, 'buckle')) }) };
}
