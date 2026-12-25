// Placeholder, to be built.
import * as THREE from '../../vendor/three.module.js';
import makeBand from './band.js';
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; }, group = (name, ...c) => { const g = new THREE.Group(); g.name = name; g.add(...c); return g; };
export default function (size) {
  const { D } = size;
  const band = size.part(makeBand);
  return { buildClasp: ({ metals, model }) => { const L = band.line(); return { group: group('clasp', mesh(new THREE.BoxGeometry(D.claspW, 2 * band.chain.head, band.chain.thickness).translate(0, 0, L.pins[band.chain.segments][1]), metals.of(model.metal).satin, 'cover')) }; } };
}
