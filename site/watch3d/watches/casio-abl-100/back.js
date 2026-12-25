// PLACEHOLDER: the back as a plain plate.
import * as THREE from '../../vendor/three.module.js';
import { D, round4 } from './dims.js';
export async function buildBack({ F }) {
  const group = new THREE.Group(), shape = new THREE.Shape(round4(D.back.corner, 0).map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }); g.translate(0, 0, D.backZ);
  group.add(new THREE.Mesh(g, F.back));
  return { group };
}
