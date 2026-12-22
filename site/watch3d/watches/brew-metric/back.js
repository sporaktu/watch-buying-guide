// PLACEHOLDER: the back as a plain plate, until its builder writes it.
import * as THREE from '../../vendor/three.module.js';
import { D, cushion } from './dims.js';
export async function buildBack({ F }) {
  const group = new THREE.Group(), m = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(cushion(D.backEdge).map(p => new THREE.Vector2(p.x, p.y))), { depth: -D.backZ + 0.2, bevelEnabled: false }), F.satin); m.position.z = D.backZ; group.add(m);
  return { group };
}
