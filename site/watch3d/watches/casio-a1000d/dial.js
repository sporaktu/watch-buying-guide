// Placeholder: a pale plate with a window and the reflector.
import * as THREE from '../../vendor/three.module.js';
import { roundPoly } from '../../kit/geo.js';
import { D, tier } from './dims.js';
import { COL } from './finish.js';

export async function buildDial({ F }) {
  const group = new THREE.Group(), v = (p) => p.map(q => new THREE.Vector2(q[0], q[1]));
  const { w, h, r, y } = D.window, hole = roundPoly([[-w / 2, y - h / 2, r], [w / 2, y - h / 2, r], [w / 2, y + h / 2, r], [-w / 2, y + h / 2, r]]);
  const s = new THREE.Shape(v(roundPoly(tier('pearl', 1)))); s.holes = [new THREE.Path(v(hole))];
  const face = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshStandardMaterial({ color: COL.pearl, roughness: 0.5 }));
  face.position.z = D.pearlZ;
  const ground = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(v(hole))), F.ground);
  ground.position.z = D.groundZ;
  group.add(face, ground);
  return { group };
}
