// PLACEHOLDER: the bezel as a plain ring, until its builder writes it.
import * as THREE from '../../vendor/three.module.js';
import { D, cushion, grow } from './dims.js';
export async function buildBezel({ F }) {
  const group = new THREE.Group(), s = new THREE.Shape(cushion(grow(D.bezelIn, D.bezelWall)).map(p => new THREE.Vector2(p.x, p.y)));
  s.holes.push(new THREE.Path(cushion(D.bezelIn).map(p => new THREE.Vector2(p.x, p.y))));
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: D.bezelTop - D.bezelFoot, bevelEnabled: false }), F.polished); m.position.z = D.bezelFoot; group.add(m);
  return { group };
}
