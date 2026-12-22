// Placeholder: a ring of the bezel's shape and a glass.
import * as THREE from '../../vendor/three.module.js';
import { roundPoly } from '../../kit/geo.js';
import { D, tier } from './dims.js';

export async function buildBezel({ M, F }) {
  const group = new THREE.Group(), shape = (d) => roundPoly(tier(...d)).map(p => new THREE.Vector2(p[0], p[1]));
  const s = new THREE.Shape(shape(['ring'])); s.holes = [new THREE.Path(shape(['inner']))];
  const g = new THREE.ExtrudeGeometry(s, { depth: D.ringZ - D.ledgeZ, bevelEnabled: false }); g.translate(0, 0, D.ledgeZ);
  group.add(new THREE.Mesh(g, F.brushed));
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(shape(['inner']))), M.crystal);
  glass.position.z = D.glassZ; glass.name = 'crystal';
  group.add(glass);
  return { group };
}
