// PLACEHOLDER: the bezel as a plain ring.
import * as THREE from '../../vendor/three.module.js';
import { D, LINE, round4 } from './dims.js';
export async function buildBezel({ S }) {
  const group = new THREE.Group(), v = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)), shape = new THREE.Shape(v(round4(LINE.bezel, 0)));
  shape.holes.push(new THREE.Path(v(round4(LINE.glass)).reverse()));
  const g = new THREE.ExtrudeGeometry(shape, { depth: 2.4, bevelEnabled: false }); g.translate(0, 0, D.bezelZ - 2.4);
  group.add(new THREE.Mesh(g, S.polished));
  return { group };
}
